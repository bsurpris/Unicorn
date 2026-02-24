import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import initDB from './db/init.js';
import authRoutes from './routes/auth.js';
import marketRoutes from './routes/markets.js';
import portfolioRoutes from './routes/portfolio.js';
import leaderboardRoutes from './routes/leaderboard.js';

dotenv.config();

// Initialize database and seed data
initDB();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/markets', marketRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`🚀 Unicorn API running on http://localhost:${PORT}`);
});
