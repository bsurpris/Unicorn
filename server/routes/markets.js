import { Router } from 'express';
import db from '../db/pool.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * LMSR (Logarithmic Market Scoring Rule) Market Maker
 * Cost function: C(q) = b * ln(e^(q_yes/b) + e^(q_no/b))
 * Price of YES: e^(q_yes/b) / (e^(q_yes/b) + e^(q_no/b))
 */
function lmsrPrice(yesShares, noShares, b) {
    const expYes = Math.exp(yesShares / b);
    const expNo = Math.exp(noShares / b);
    return expYes / (expYes + expNo);
}

function lmsrCost(yesShares, noShares, b) {
    return b * Math.log(Math.exp(yesShares / b) + Math.exp(noShares / b));
}

// Get all markets
router.get('/', (req, res) => {
    try {
        const { category, search, sort } = req.query;
        let query = 'SELECT * FROM markets WHERE 1=1';
        const params = [];

        if (category && category !== 'all') {
            query += ' AND category = ?';
            params.push(category);
        }
        if (search) {
            query += ' AND (startup_name LIKE ? OR question LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }

        switch (sort) {
            case 'volume': query += ' ORDER BY volume DESC'; break;
            case 'newest': query += ' ORDER BY created_at DESC'; break;
            case 'closing': query += ' ORDER BY resolution_date ASC'; break;
            default: query += ' ORDER BY volume DESC';
        }

        const rows = db.prepare(query).all(...params);

        const markets = rows.map(m => {
            const b = m.liquidity_param;
            const yesPrice = lmsrPrice(m.yes_shares, m.no_shares, b);
            return {
                ...m,
                resolved: !!m.resolved,
                yes_price: Math.round(yesPrice * 100) / 100,
                no_price: Math.round((1 - yesPrice) * 100) / 100,
            };
        });

        res.json(markets);
    } catch (err) {
        console.error('Fetch markets error:', err);
        res.status(500).json({ error: 'Failed to fetch markets' });
    }
});

// Get single market
router.get('/:id', (req, res) => {
    try {
        const m = db.prepare('SELECT * FROM markets WHERE id = ?').get(req.params.id);
        if (!m) return res.status(404).json({ error: 'Market not found' });

        const b = m.liquidity_param;
        const yesPrice = lmsrPrice(m.yes_shares, m.no_shares, b);

        const trades = db.prepare(
            `SELECT t.*, u.username FROM trades t
       JOIN users u ON t.user_id = u.id
       WHERE t.market_id = ? ORDER BY t.created_at DESC LIMIT 20`
        ).all(req.params.id);

        res.json({
            ...m,
            resolved: !!m.resolved,
            yes_price: Math.round(yesPrice * 100) / 100,
            no_price: Math.round((1 - yesPrice) * 100) / 100,
            recent_trades: trades,
        });
    } catch (err) {
        console.error('Fetch market error:', err);
        res.status(500).json({ error: 'Failed to fetch market' });
    }
});

// Create market (admin only)
router.post('/', authenticate, requireAdmin, (req, res) => {
    try {
        const { startup_name, question, description, category, resolution_date, industry } = req.body;
        if (!startup_name || !question || !resolution_date) {
            return res.status(400).json({ error: 'Startup name, question, and resolution date required' });
        }

        const result = db.prepare(
            `INSERT INTO markets (startup_name, question, description, category, resolution_date, industry, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(startup_name, question, description || '', category || 'General', resolution_date, industry || 'Tech', req.user.id);

        const m = db.prepare('SELECT * FROM markets WHERE id = ?').get(result.lastInsertRowid);
        const b = m.liquidity_param;
        const yesPrice = lmsrPrice(m.yes_shares, m.no_shares, b);

        res.json({
            ...m,
            resolved: !!m.resolved,
            yes_price: Math.round(yesPrice * 100) / 100,
            no_price: Math.round((1 - yesPrice) * 100) / 100,
        });
    } catch (err) {
        console.error('Create market error:', err);
        res.status(500).json({ error: 'Failed to create market' });
    }
});

// Buy shares
router.post('/:id/trade', authenticate, (req, res) => {
    try {
        const { outcome, shares } = req.body;
        const marketId = req.params.id;
        const sharesNum = parseFloat(shares);

        if (!outcome || !shares || sharesNum <= 0) {
            return res.status(400).json({ error: 'Valid outcome and positive shares required' });
        }
        if (outcome !== 'yes' && outcome !== 'no') {
            return res.status(400).json({ error: 'Outcome must be yes or no' });
        }

        // Use a transaction for atomicity
        const executeTrade = db.transaction(() => {
            const market = db.prepare('SELECT * FROM markets WHERE id = ?').get(marketId);
            if (!market) throw new Error('Market not found');
            if (market.resolved) throw new Error('Market is resolved');

            const b = market.liquidity_param;
            let oldYes = market.yes_shares;
            let oldNo = market.no_shares;

            // Calculate cost using LMSR
            const oldCost = lmsrCost(oldYes, oldNo, b);
            let newYes = oldYes, newNo = oldNo;
            if (outcome === 'yes') newYes += sharesNum;
            else newNo += sharesNum;
            const newCost = lmsrCost(newYes, newNo, b);
            const tradeCost = Math.round((newCost - oldCost) * 100) / 100;

            // Check user balance
            const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);
            if (user.balance < tradeCost) {
                throw new Error(`Insufficient balance. Need $${tradeCost}, have $${user.balance.toFixed(2)}`);
            }

            // Execute trade
            db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(tradeCost, req.user.id);
            db.prepare('UPDATE markets SET yes_shares = ?, no_shares = ?, volume = volume + ? WHERE id = ?')
                .run(newYes, newNo, Math.abs(tradeCost), marketId);

            const price = tradeCost / sharesNum;

            // Update position
            const pos = db.prepare(
                'SELECT * FROM positions WHERE user_id = ? AND market_id = ? AND outcome = ?'
            ).get(req.user.id, marketId, outcome);

            if (pos) {
                const totalShares = pos.shares + sharesNum;
                const totalCostNew = pos.total_cost + tradeCost;
                db.prepare('UPDATE positions SET shares = ?, avg_price = ?, total_cost = ? WHERE id = ?')
                    .run(totalShares, totalCostNew / totalShares, totalCostNew, pos.id);
            } else {
                db.prepare(
                    'INSERT INTO positions (user_id, market_id, outcome, shares, avg_price, total_cost) VALUES (?, ?, ?, ?, ?, ?)'
                ).run(req.user.id, marketId, outcome, sharesNum, price, tradeCost);
            }

            // Record trade
            db.prepare(
                'INSERT INTO trades (user_id, market_id, outcome, side, shares, price, cost) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).run(req.user.id, marketId, outcome, 'buy', sharesNum, price, tradeCost);

            const yesPrice = lmsrPrice(newYes, newNo, b);
            const updatedUser = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);

            return {
                trade: { outcome, shares: sharesNum, cost: tradeCost, price },
                market: { yes_price: Math.round(yesPrice * 100) / 100, no_price: Math.round((1 - yesPrice) * 100) / 100 },
                balance: updatedUser.balance,
            };
        });

        const result = executeTrade();
        res.json(result);
    } catch (err) {
        console.error('Trade error:', err);
        res.status(400).json({ error: err.message || 'Trade failed' });
    }
});

// Resolve market (admin only)
router.post('/:id/resolve', authenticate, requireAdmin, (req, res) => {
    try {
        const { outcome } = req.body;
        if (outcome !== 'yes' && outcome !== 'no') {
            return res.status(400).json({ error: 'Outcome must be yes or no' });
        }

        const resolveMarket = db.transaction(() => {
            db.prepare('UPDATE markets SET resolved = 1, resolved_outcome = ? WHERE id = ?')
                .run(outcome, req.params.id);

            // Pay out winning positions
            const positions = db.prepare(
                'SELECT * FROM positions WHERE market_id = ? AND outcome = ? AND shares > 0'
            ).all(req.params.id, outcome);

            for (const pos of positions) {
                const payout = pos.shares; // Each share pays $1 on correct outcome
                db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(payout, pos.user_id);
            }
        });

        resolveMarket();
        res.json({ message: 'Market resolved', outcome });
    } catch (err) {
        console.error('Resolve error:', err);
        res.status(500).json({ error: 'Failed to resolve market' });
    }
});

export default router;
