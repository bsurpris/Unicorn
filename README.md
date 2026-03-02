# Unicorn

A full-stack prediction market web application where users trade on the future of tech startups. Users buy and sell YES or NO shares on questions like "Will Stripe IPO by end of 2027?" using virtual currency, with prices driven by a Logarithmic Market Scoring Rule (LMSR) automated market maker.

## Function

- User registration and login with JWT-based authentication
- Browse, search, and filter prediction markets by category (IPO, Acquisition, Shutdown)
- Buy and sell YES/NO shares with dynamic pricing
- Track positions, profit/loss, and trade history in a personal portfolio
- Compete on a global leaderboard ranked by portfolio value
- Admin users can create and resolve markets

## Lessons Learned

This project was built as a result of several debates between me and a my friends about the start-up world and a desire to get more experience with full-stack web development. Some of my key takeaways include:

- **React and component-based architecture** — structuring a frontend with reusable components, context-based state management, and client-side routing
- **RESTful API design** — building a backend with Express that follows REST conventions for clean separation between client and server
- **Database modeling** — designing relational schemas with SQLite for users, markets, positions, and trades, including foreign key relationships and transactions
- **Authentication and security** — implementing JWT-based auth with password hashing (bcrypt) and protected route middleware
- **Market mechanics** — understanding and implementing the LMSR pricing algorithm used in real prediction markets

## Installation

### Prerequisites

- Node.js v18 or higher
- npm

### Setup

```bash
git clone https://github.com/bsurpris/Unicorn.git
cd Unicorn

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

## Usage

Start the backend server:

```bash
cd server
npm run dev
```

In a separate terminal, start the frontend:

```bash
cd client
npm run dev
```

The app will be available at `http://localhost:5173`. The API runs on `http://localhost:3001`.

### Demo Accounts

The database is seeded automatically on first run with two accounts:

| Username | Password  | Role  |
|----------|-----------|-------|
| admin    | admin123  | Admin |
| demo     | demo123   | User  |

## License

This project is licensed under the [MIT License](LICENSE).
