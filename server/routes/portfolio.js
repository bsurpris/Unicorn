import { Router } from 'express';
import db from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

function lmsrPrice(yesShares, noShares, b) {
    const expYes = Math.exp(yesShares / b);
    const expNo = Math.exp(noShares / b);
    return expYes / (expYes + expNo);
}

// Get user portfolio
router.get('/', authenticate, (req, res) => {
    try {
        const rows = db.prepare(
            `SELECT p.*, m.startup_name, m.question, m.resolved, m.resolved_outcome,
              m.yes_shares, m.no_shares, m.liquidity_param, m.resolution_date
       FROM positions p
       JOIN markets m ON p.market_id = m.id
       WHERE p.user_id = ? AND p.shares > 0
       ORDER BY p.created_at DESC`
        ).all(req.user.id);

        const positions = rows.map(p => {
            const b = p.liquidity_param;
            const currentYesPrice = lmsrPrice(p.yes_shares, p.no_shares, b);
            const currentPrice = p.outcome === 'yes' ? currentYesPrice : (1 - currentYesPrice);
            const currentValue = p.shares * currentPrice;
            const totalCost = p.total_cost;
            const pnl = currentValue - totalCost;
            const pnlPercent = totalCost > 0 ? (pnl / totalCost) * 100 : 0;

            return {
                ...p,
                resolved: !!p.resolved,
                current_price: Math.round(currentPrice * 100) / 100,
                current_value: Math.round(currentValue * 100) / 100,
                pnl: Math.round(pnl * 100) / 100,
                pnl_percent: Math.round(pnlPercent * 100) / 100,
            };
        });

        const totalValue = positions.reduce((sum, p) => sum + p.current_value, 0);
        const totalCost = positions.reduce((sum, p) => sum + p.total_cost, 0);
        const totalPnl = totalValue - totalCost;

        const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);

        res.json({
            positions,
            summary: {
                total_value: Math.round(totalValue * 100) / 100,
                total_cost: Math.round(totalCost * 100) / 100,
                total_pnl: Math.round(totalPnl * 100) / 100,
                cash_balance: user.balance,
                total_portfolio: Math.round((totalValue + user.balance) * 100) / 100,
            },
        });
    } catch (err) {
        console.error('Portfolio error:', err);
        res.status(500).json({ error: 'Failed to fetch portfolio' });
    }
});

// Get trade history
router.get('/trades', authenticate, (req, res) => {
    try {
        const rows = db.prepare(
            `SELECT t.*, m.startup_name, m.question
       FROM trades t
       JOIN markets m ON t.market_id = m.id
       WHERE t.user_id = ?
       ORDER BY t.created_at DESC
       LIMIT 50`
        ).all(req.user.id);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch trades' });
    }
});

export default router;
