import { useState, useEffect } from 'react';
import { api } from '../api';

export default function LeaderboardPage() {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLeaderboard();
    }, []);

    const fetchLeaderboard = async () => {
        try {
            setLoading(true);
            const data = await api.getLeaderboard();
            setLeaderboard(data);
        } catch (err) {
            console.error('Failed to fetch leaderboard:', err);
        } finally {
            setLoading(false);
        }
    };

    const getRank = (index) => `#${index + 1}`;

    if (loading) return <div className="loading-spinner" style={{ minHeight: '60vh' }}><div className="spinner" /></div>;

    return (
        <main className="main-content">
            <div className="page-header fade-in-up">
                <h1>Leaderboard</h1>
                <p>Top traders ranked by total portfolio value</p>
            </div>

            <div className="leaderboard-list">
                {leaderboard.map((entry, i) => (
                    <div
                        key={entry.id}
                        className={`leaderboard-item fade-in-up stagger-${Math.min(i + 1, 4)} ${i < 3 ? 'top-3' : ''}`}
                    >
                        <div className="leaderboard-rank">
                            {getRank(i)}
                        </div>

                        <div className="leaderboard-user">
                            <div
                                className="user-avatar"
                                style={{ backgroundColor: entry.avatar_color }}
                            >
                                {entry.username[0]}
                            </div>
                            <div>
                                <div className="leaderboard-username">{entry.username}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                    {entry.num_positions} active position{entry.num_positions !== 1 ? 's' : ''}
                                </div>
                            </div>
                        </div>

                        <div className="leaderboard-stats">
                            <div className="leaderboard-stat">
                                <div className="stat-label">Portfolio</div>
                                <div className="stat-value">${entry.total_portfolio.toLocaleString()}</div>
                            </div>
                            <div className="leaderboard-stat">
                                <div className="stat-label">Return</div>
                                <div className="stat-value" style={{
                                    color: entry.total_return >= 0 ? 'var(--green)' : 'var(--red)'
                                }}>
                                    {entry.total_return >= 0 ? '+' : ''}${entry.total_return.toFixed(2)}
                                    <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                                        {' '}({entry.return_percent >= 0 ? '+' : ''}{entry.return_percent.toFixed(1)}%)
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                {leaderboard.length === 0 && (
                    <div className="empty-state">
                        <div className="icon">—</div>
                        <h3>No traders yet</h3>
                        <p>Be the first to start trading!</p>
                    </div>
                )}
            </div>
        </main>
    );
}
