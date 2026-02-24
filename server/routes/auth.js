import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// Register
router.post('/register', (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Please enter a valid email address' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
        if (existing) {
            return res.status(400).json({ error: 'Username or email already taken' });
        }

        const colors = ['#6C5CE7', '#00B894', '#E17055', '#0984E3', '#FDCB6E', '#E84393', '#00CEC9', '#FF7675'];
        const avatarColor = colors[Math.floor(Math.random() * colors.length)];

        const hash = bcrypt.hashSync(password, 10);
        const result = db.prepare(
            `INSERT INTO users (username, email, password_hash, avatar_color) VALUES (?, ?, ?, ?)`
        ).run(username, email, hash, avatarColor);

        const user = db.prepare(
            'SELECT id, username, email, balance, is_admin, avatar_color FROM users WHERE id = ?'
        ).get(result.lastInsertRowid);

        const token = jwt.sign(
            { id: user.id, username: user.username, is_admin: !!user.is_admin },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({ token, user: { ...user, is_admin: !!user.is_admin } });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
router.post('/login', (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password required' });
        }

        const user = db.prepare(
            'SELECT id, username, email, password_hash, balance, is_admin, avatar_color FROM users WHERE username = ?'
        ).get(username);

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const valid = bcrypt.compareSync(password, user.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, is_admin: !!user.is_admin },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        const { password_hash, ...safeUser } = user;
        res.json({ token, user: { ...safeUser, is_admin: !!safeUser.is_admin } });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get current user profile
router.get('/me', authenticate, (req, res) => {
    try {
        const user = db.prepare(
            'SELECT id, username, email, balance, is_admin, avatar_color, created_at FROM users WHERE id = ?'
        ).get(req.user.id);

        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json({ ...user, is_admin: !!user.is_admin });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

export default router;
