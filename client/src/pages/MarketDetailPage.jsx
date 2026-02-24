import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function MarketDetailPage() {
    const { id } = useParams();
    const { user, refreshUser } = useAuth();
    const [market, setMarket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [outcome, setOutcome] = useState('yes');
    const [shares, setShares] = useState('10');
    const [trading, setTrading] = useState(false);
    const [toast, setToast] = useState(null);

    useEffect(() => {
        fetchMarket();
    }, [id]);

    const fetchMarket = async () => {
        try {
            setLoading(true);
            const data = await api.getMarket(id);
            setMarket(data);
        } catch (err) {
            console.error('Failed to fetch market:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleTrade = async () => {
        if (!shares || parseFloat(shares) <= 0) return;
        setTrading(true);
        try {
            const result = await api.trade(id, outcome, parseFloat(shares));
            showToast(`Bought ${shares} ${outcome.toUpperCase()} shares for $${result.trade.cost.toFixed(2)}`, 'success');
            await fetchMarket();
            await refreshUser();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            setTrading(false);
        }
    };

    const handleResolve = async (resolveOutcome) => {
        if (!confirm(`Resolve this market as ${resolveOutcome.toUpperCase()}?`)) return;
        try {
            await api.resolveMarket(id, resolveOutcome);
            showToast(`Market resolved as ${resolveOutcome.toUpperCase()}`, 'success');
            await fetchMarket();
        } catch (err) {
            showToast(err.message, 'error');
        }
    };

    const showToast = (message, type) => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const estimateCost = () => {
        if (!market || !shares) return 0;
        const s = parseFloat(shares);
        const price = outcome === 'yes' ? market.yes_price : market.no_price;
        return (s * price).toFixed(2);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    const timeAgo = (date) => {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
        return `${Math.floor(seconds / 86400)}d ago`;
    };

    if (loading) return <div className="loading-spinner" style={{ minHeight: '60vh' }}><div className="spinner" /></div>;
    if (!market) return <div className="main-content"><div className="empty-state"><h3>Market not found</h3></div></div>;

    return (
        <main className="main-content">
            <Link to="/" className="back-link">← Back to markets</Link>

            <div className="market-detail fade-in-up">
                <div className="market-detail-main">
                    {/* Header */}
                    <div className="market-detail-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                            <span className={`market-tag ${market.category?.toLowerCase()}`}>
                                {market.category}
                            </span>
                            <span style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                                {market.startup_name}
                            </span>
                            {market.industry && (
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>• {market.industry}</span>
                            )}
                            {market.resolved && (
                                <span className={`resolved-badge ${market.resolved_outcome}`}>
                                    ✓ Resolved: {market.resolved_outcome?.toUpperCase()}
                                </span>
                            )}
                        </div>

                        <h1>{market.question}</h1>
                        {market.description && <p className="description">{market.description}</p>}

                        <div className="market-detail-prices">
                            <div className="detail-price-card yes">
                                <div className="price-label">Yes Price</div>
                                <div className="price-value">{Math.round(market.yes_price * 100)}¢</div>
                            </div>
                            <div className="detail-price-card no">
                                <div className="price-label">No Price</div>
                                <div className="price-value">{Math.round(market.no_price * 100)}¢</div>
                            </div>
                        </div>

                        <div className="market-meta-grid">
                            <div className="meta-item">
                                <div className="meta-label">Volume</div>
                                <div className="meta-value">${parseFloat(market.volume).toLocaleString()}</div>
                            </div>
                            <div className="meta-item">
                                <div className="meta-label">Resolution Date</div>
                                <div className="meta-value">{formatDate(market.resolution_date)}</div>
                            </div>
                            <div className="meta-item">
                                <div className="meta-label">Status</div>
                                <div className="meta-value" style={{ color: market.resolved ? 'var(--yellow)' : 'var(--green)' }}>
                                    {market.resolved ? 'Resolved' : 'Active'}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Recent trades */}
                    <div className="recent-trades">
                        <h2>Recent Activity</h2>
                        {market.recent_trades?.length > 0 ? (
                            market.recent_trades.map((trade, i) => (
                                <div className="trade-item" key={i}>
                                    <span className="trade-user">{trade.username}</span>
                                    <span className="trade-action">
                                        bought <span className={`outcome-${trade.outcome}`}>{trade.outcome.toUpperCase()}</span>
                                    </span>
                                    <span className="trade-shares">{parseFloat(trade.shares).toFixed(0)} shares</span>
                                    <span className="trade-time">{timeAgo(trade.created_at)}</span>
                                </div>
                            ))
                        ) : (
                            <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                                No trades yet — be the first!
                            </div>
                        )}
                    </div>

                    {/* Admin resolve */}
                    {user?.is_admin && !market.resolved && (
                        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-lg)' }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '12px' }}>⚙️ Admin: Resolve Market</h2>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button className="btn btn-green btn-sm" onClick={() => handleResolve('yes')}>Resolve YES</button>
                                <button className="btn btn-red btn-sm" onClick={() => handleResolve('no')}>Resolve NO</button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Trade Panel */}
                <div className="trade-panel">
                    <h2>Place a Trade</h2>

                    {market.resolved ? (
                        <div className="empty-state" style={{ padding: '24px 0' }}>
                            <div className="icon">🔒</div>
                            <h3>Market Resolved</h3>
                            <p>This market has been resolved as {market.resolved_outcome?.toUpperCase()}</p>
                        </div>
                    ) : (
                        <>
                            <div className="trade-outcome-selector">
                                <button
                                    className={`outcome-btn yes ${outcome === 'yes' ? 'active' : ''}`}
                                    onClick={() => setOutcome('yes')}
                                >
                                    YES {Math.round(market.yes_price * 100)}¢
                                </button>
                                <button
                                    className={`outcome-btn no ${outcome === 'no' ? 'active' : ''}`}
                                    onClick={() => setOutcome('no')}
                                >
                                    NO {Math.round(market.no_price * 100)}¢
                                </button>
                            </div>

                            <div className="trade-shares-input">
                                <label>Number of shares</label>
                                <div className="shares-input-wrapper">
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={shares}
                                        onChange={(e) => setShares(e.target.value)}
                                        placeholder="Enter shares"
                                    />
                                </div>
                                <div className="shares-presets">
                                    {[5, 10, 25, 50, 100].map(n => (
                                        <button key={n} onClick={() => setShares(String(n))}>{n}</button>
                                    ))}
                                </div>
                            </div>

                            <div className="trade-summary">
                                <div className="trade-summary-row">
                                    <span className="label">Outcome</span>
                                    <span className="value" style={{ color: outcome === 'yes' ? 'var(--green)' : 'var(--red)' }}>
                                        {outcome.toUpperCase()}
                                    </span>
                                </div>
                                <div className="trade-summary-row">
                                    <span className="label">Shares</span>
                                    <span className="value">{shares || 0}</span>
                                </div>
                                <div className="trade-summary-row">
                                    <span className="label">Avg Price</span>
                                    <span className="value">~{Math.round((outcome === 'yes' ? market.yes_price : market.no_price) * 100)}¢</span>
                                </div>
                                <div className="trade-summary-row total">
                                    <span className="label">Est. Cost</span>
                                    <span className="value">~${estimateCost()}</span>
                                </div>
                            </div>

                            <button
                                className={`btn ${outcome === 'yes' ? 'btn-green' : 'btn-red'}`}
                                style={{ width: '100%' }}
                                onClick={handleTrade}
                                disabled={trading || !shares || parseFloat(shares) <= 0}
                            >
                                {trading ? 'Processing...' : `Buy ${outcome.toUpperCase()}`}
                            </button>

                            <div style={{ marginTop: '12px', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                Your balance: ${Number(user?.balance || 0).toLocaleString()}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {toast && (
                <div className={`toast ${toast.type}`}>
                    {toast.type === 'success' ? '✅' : '❌'} {toast.message}
                </div>
            )}
        </main>
    );
}
