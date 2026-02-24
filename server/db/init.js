import db from './pool.js';
import bcrypt from 'bcryptjs';

function initDB() {
  try {
    // Users table
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        balance REAL DEFAULT 10000.00,
        is_admin INTEGER DEFAULT 0,
        avatar_color TEXT DEFAULT '#6C5CE7',
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);

    // Markets table
    db.exec(`
      CREATE TABLE IF NOT EXISTS markets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        startup_name TEXT NOT NULL,
        question TEXT NOT NULL,
        description TEXT,
        category TEXT DEFAULT 'General',
        outcome_type TEXT DEFAULT 'binary',
        resolution_date TEXT NOT NULL,
        resolved INTEGER DEFAULT 0,
        resolved_outcome TEXT,
        yes_shares REAL DEFAULT 100.0,
        no_shares REAL DEFAULT 100.0,
        liquidity_param REAL DEFAULT 100.0,
        volume REAL DEFAULT 0,
        created_by INTEGER REFERENCES users(id),
        created_at TEXT DEFAULT (datetime('now')),
        logo_url TEXT,
        industry TEXT
      );
    `);

    // Positions table
    db.exec(`
      CREATE TABLE IF NOT EXISTS positions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES users(id),
        market_id INTEGER REFERENCES markets(id),
        outcome TEXT NOT NULL,
        shares REAL DEFAULT 0,
        avg_price REAL DEFAULT 0,
        total_cost REAL DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now')),
        UNIQUE(user_id, market_id, outcome)
      );
    `);

    // Trades table
    db.exec(`
      CREATE TABLE IF NOT EXISTS trades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER REFERENCES users(id),
        market_id INTEGER REFERENCES markets(id),
        outcome TEXT NOT NULL,
        side TEXT NOT NULL,
        shares REAL NOT NULL,
        price REAL NOT NULL,
        cost REAL NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);

    // Seed admin user
    const adminExists = db.prepare("SELECT id FROM users WHERE username = 'admin'").get();
    if (!adminExists) {
      const hash = bcrypt.hashSync('admin123', 10);
      db.prepare(
        `INSERT INTO users (username, email, password_hash, balance, is_admin, avatar_color)
         VALUES (?, ?, ?, 50000, 1, '#6C5CE7')`
      ).run('admin', 'admin@unicorn.io', hash);
    }

    // Seed demo user
    const demoExists = db.prepare("SELECT id FROM users WHERE username = 'demo'").get();
    if (!demoExists) {
      const hash = bcrypt.hashSync('demo123', 10);
      db.prepare(
        `INSERT INTO users (username, email, password_hash, balance, is_admin, avatar_color)
         VALUES (?, ?, ?, 10000, 0, '#00B894')`
      ).run('demo', 'demo@unicorn.io', hash);
    }

    // Seed markets
    const marketsExist = db.prepare("SELECT id FROM markets LIMIT 1").get();
    if (!marketsExist) {
      const admin = db.prepare("SELECT id FROM users WHERE username = 'admin'").get();
      const adminId = admin.id;

      const insertMarket = db.prepare(
        `INSERT INTO markets (startup_name, question, description, category, resolution_date, yes_shares, no_shares, liquidity_param, volume, created_by, industry)
         VALUES (?, ?, ?, ?, ?, ?, ?, 100, ?, ?, ?)`
      );

      const markets = [
        { startup: 'Stripe', question: 'Will Stripe IPO by end of 2027?', desc: 'Stripe has been one of the most anticipated IPOs in tech. Will they finally go public?', category: 'IPO', date: '2027-12-31', industry: 'Fintech', yes: 140, no: 60 },
        { startup: 'SpaceX', question: 'Will SpaceX be acquired before 2028?', desc: 'Could the aerospace giant be acquired by another entity?', category: 'Acquisition', date: '2028-01-01', industry: 'Aerospace', yes: 15, no: 185 },
        { startup: 'OpenAI', question: 'Will OpenAI IPO by 2027?', desc: 'With rapid growth and massive valuation, will OpenAI go public?', category: 'IPO', date: '2027-12-31', industry: 'AI/ML', yes: 120, no: 80 },
        { startup: 'Databricks', question: 'Will Databricks IPO by mid-2027?', desc: 'The data lakehouse company has been IPO-ready for years.', category: 'IPO', date: '2027-06-30', industry: 'Data/Cloud', yes: 130, no: 70 },
        { startup: 'Discord', question: 'Will Discord shut down or be acquired by 2027?', desc: 'After rejecting Microsoft, will Discord find another path?', category: 'Acquisition', date: '2027-12-31', industry: 'Social', yes: 55, no: 145 },
        { startup: 'Figma', question: 'Will Figma IPO independently by 2027?', desc: 'After the Adobe deal fell through, Figma is charting its own course.', category: 'IPO', date: '2027-12-31', industry: 'Design', yes: 105, no: 95 },
        { startup: 'Canva', question: 'Will Canva go public by end of 2026?', desc: 'The Australian design unicorn has been profitable for years.', category: 'IPO', date: '2026-12-31', industry: 'Design', yes: 90, no: 110 },
        { startup: 'Anthropic', question: 'Will Anthropic be acquired by Amazon by 2027?', desc: 'Amazon has invested heavily. Will they complete an acquisition?', category: 'Acquisition', date: '2027-12-31', industry: 'AI/ML', yes: 70, no: 130 },
      ];

      const insertMany = db.transaction(() => {
        for (const m of markets) {
          insertMarket.run(m.startup, m.question, m.desc, m.category, m.date, m.yes, m.no, (m.yes + m.no - 200) * 50, adminId, m.industry);
        }
      });
      insertMany();
    }

    console.log('✅ Database initialized successfully!');
    console.log('👤 Admin: admin / admin123');
    console.log('👤 Demo:  demo / demo123');
  } catch (err) {
    console.error('❌ Error initializing database:', err);
    throw err;
  }
}

export default initDB;
