import { Router } from 'express';
import db from '../db/pool.js';

const router = Router();

function lmsrPrice(yesShares, noShares, b) {
    const expYes = Math.exp(yesShares / b);
    const expNo = Math.exp(noShares / b);
    return expYes / (expYes + expNo);
}

// Get leaderboard
router.get('/', (req, res) => {
    try {
        const users = db.prepare(
            'SELECT id, username, avatar_color, balance, created_at FROM users ORDER BY id'
        ).all();

        const leaderboard = [];

        for (const user of users) {
            const positions = db.prepare(
                `SELECT p.*, m.yes_shares, m.no_shares, m.liquidity_param, m.resolved, m.resolved_outcome
         FROM positions p
         JOIN markets m ON p.market_id = m.id
         WHERE p.user_id = ? AND p.shares > 0`
            ).all(user.id);

            let portfolioValue = 0;
            let totalInvested = 0;

            for (const pos of positions) {
                const b = pos.liquidity_param;
                const yesPrice = lmsrPrice(pos.yes_shares, pos.no_shares, b);
                const price = pos.outcome === 'yes' ? yesPrice : (1 - yesPrice);

                if (pos.resolved) {
                    portfolioValue += pos.resolved_outcome === pos.outcome ? pos.shares : 0;
                } else {
                    portfolioValue += pos.shares * price;
                }
                totalInvested += pos.total_cost;
            }

            const totalPortfolio = user.balance + portfolioValue;
            const initialBalance = user.username === 'admin' ? 50000 : 10000;
            const totalReturn = totalPortfolio - initialBalance;
            const returnPercent = (totalReturn / initialBalance) * 100;

            leaderboard.push({
                id: user.id,
                username: user.username,
                avatar_color: user.avatar_color,
                total_portfolio: Math.round(totalPortfolio * 100) / 100,
                total_return: Math.round(totalReturn * 100) / 100,
                return_percent: Math.round(returnPercent * 100) / 100,
                num_positions: positions.length,
                joined: user.created_at,
            });
        }

        leaderboard.sort((a, b) => b.total_portfolio - a.total_portfolio);
        res.json(leaderboard);
    } catch (err) {
        console.error('Leaderboard error:', err);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});

export default router;
