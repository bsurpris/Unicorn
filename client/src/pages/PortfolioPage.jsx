import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function PortfolioPage() {
    const [portfolio, setPortfolio] = useState(null);
    const [trades, setTrades] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('positions');

    useEffect(() => {
        fetchPortfolio();
    }, []);

    const fetchPortfolio = async () => {
        try {
            setLoading(true);
            const [portfolioData, tradesData] = await Promise.all([
                api.getPortfolio(),
                api.getTrades(),
            ]);
            setPortfolio(portfolioData);
            setTrades(tradesData);
        } catch (err) {
            console.error('Failed to fetch portfolio:', err);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    if (loading) return <div className="loading-spinner" style={{ minHeight: '60vh' }}><div className="spinner" /></div>;

    const summary = portfolio?.summary;

    return (
        <main className="main-content">
            <div className="page-header fade-in-up">
                <h1>Portfolio</h1>
                <p>Track your positions, returns, and trade history</p>
            </div>

            {/* Stats Grid */}
            <div className="portfolio-stats fade-in-up stagger-1">
                <div className="stat-card purple">
                    <div className="stat-label">Total Portfolio</div>
                    <div className="stat-value">${summary?.total_portfolio?.toLocaleString() || '0'}</div>
                </div>
                <div className="stat-card green">
                    <div className="stat-label">Cash Balance</div>
                    <div className="stat-value">${summary?.cash_balance?.toLocaleString() || '0'}</div>
                </div>
                <div className="stat-card blue">
                    <div className="stat-label">Positions Value</div>
                    <div className="stat-value">${summary?.total_value?.toLocaleString() || '0'}</div>
                </div>
                <div className="stat-card yellow">
                    <div className="stat-label">Total P&L</div>
                    <div className="stat-value" style={{ color: summary?.total_pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
                        {summary?.total_pnl >= 0 ? '+' : ''}${summary?.total_pnl?.toFixed(2) || '0.00'}
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="positions-table fade-in-up stagger-2">
                <div className="positions-table-header">
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            className={`filter-pill ${tab === 'positions' ? 'active' : ''}`}
                            onClick={() => setTab('positions')}
                        >
                            Positions ({portfolio?.positions?.length || 0})
                        </button>
                        <button
                            className={`filter-pill ${tab === 'history' ? 'active' : ''}`}
                            onClick={() => setTab('history')}
                        >
                            Trade History ({trades.length})
                        </button>
                    </div>
                </div>

                {tab === 'positions' ? (
                    portfolio?.positions?.length > 0 ? (
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Market</th>
                                        <th>Outcome</th>
                                        <th>Shares</th>
                                        <th>Avg Price</th>
                                        <th>Current</th>
                                        <th>Value</th>
                                        <th>P&L</th>
                                        <th>Closes</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {portfolio.positions.map((pos, i) => (
                                        <tr key={i}>
                                            <td>
                                                <Link to={`/markets/${pos.market_id}`} className="td-startup" style={{ color: 'var(--accent-secondary)' }}>
                                                    {pos.startup_name}
                                                </Link>
                                            </td>
                                            <td><span className={`td-outcome ${pos.outcome}`}>{pos.outcome}</span></td>
                                            <td style={{ fontWeight: 600 }}>{parseFloat(pos.shares).toFixed(0)}</td>
                                            <td>{(parseFloat(pos.avg_price) * 100).toFixed(0)}¢</td>
                                            <td>{(pos.current_price * 100).toFixed(0)}¢</td>
                                            <td style={{ fontWeight: 600 }}>${pos.current_value.toFixed(2)}</td>
                                            <td className={`td-pnl ${pos.pnl >= 0 ? 'positive' : 'negative'}`}>
                                                {pos.pnl >= 0 ? '+' : ''}${pos.pnl.toFixed(2)}
                                                <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                                                    {' '}({pos.pnl_percent >= 0 ? '+' : ''}{pos.pnl_percent.toFixed(1)}%)
                                                </span>
                                            </td>
                                            <td style={{ color: 'var(--text-tertiary)', fontSize: '0.82rem' }}>
                                                {formatDate(pos.resolution_date)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <div className="icon">📊</div>
                            <h3>No positions yet</h3>
                            <p>Start trading on markets to build your portfolio</p>
                            <Link to="/" className="btn btn-primary btn-sm" style={{ marginTop: '16px', display: 'inline-flex' }}>
                                Browse Markets
                            </Link>
                        </div>
                    )
                ) : (
                    trades.length > 0 ? (
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Market</th>
                                        <th>Side</th>
                                        <th>Outcome</th>
                                        <th>Shares</th>
                                        <th>Price</th>
                                        <th>Cost</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {trades.map((trade, i) => (
                                        <tr key={i}>
                                            <td style={{ color: 'var(--text-tertiary)', fontSize: '0.82rem' }}>
                                                {formatDate(trade.created_at)}
                                            </td>
                                            <td>
                                                <Link to={`/markets/${trade.market_id}`} style={{ color: 'var(--accent-secondary)', fontWeight: 500 }}>
                                                    {trade.startup_name}
                                                </Link>
                                            </td>
                                            <td style={{ textTransform: 'uppercase', fontWeight: 600, fontSize: '0.8rem' }}>{trade.side}</td>
                                            <td><span className={`td-outcome ${trade.outcome}`}>{trade.outcome}</span></td>
                                            <td style={{ fontWeight: 600 }}>{parseFloat(trade.shares).toFixed(0)}</td>
                                            <td>{(parseFloat(trade.price) * 100).toFixed(1)}¢</td>
                                            <td style={{ fontWeight: 600 }}>${parseFloat(trade.cost).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <div className="icon">📜</div>
                            <h3>No trades yet</h3>
                            <p>Your trade history will appear here</p>
                        </div>
                    )
                )}
            </div>
        </main>
    );
}
