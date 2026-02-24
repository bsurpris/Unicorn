import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function MarketsPage() {
    const [markets, setMarkets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const [sort, setSort] = useState('volume');

    useEffect(() => {
        fetchMarkets();
    }, [category, sort]);

    const fetchMarkets = async () => {
        try {
            setLoading(true);
            const params = {};
            if (category !== 'all') params.category = category;
            if (sort) params.sort = sort;
            if (search) params.search = search;
            const data = await api.getMarkets(params);
            setMarkets(data);
        } catch (err) {
            console.error('Failed to fetch markets:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchMarkets();
    };

    const getCategoryClass = (cat) => {
        switch (cat?.toLowerCase()) {
            case 'ipo': return 'ipo';
            case 'acquisition': return 'acquisition';
            case 'shutdown': return 'shutdown';
            default: return 'general';
        }
    };

    const getStartupInitials = (name) => {
        return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    };

    const formatVolume = (vol) => {
        const v = parseFloat(vol);
        if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
        if (v >= 1000) return `$${(v / 1000).toFixed(1)}K`;
        return `$${v.toFixed(0)}`;
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    return (
        <main className="main-content">
            <div className="page-header fade-in-up">
                <h1>Prediction Markets</h1>
                <p>Trade on the future of startups. Buy YES or NO shares based on your predictions.</p>
            </div>

            <div className="filters-bar fade-in-up stagger-1">
                <form onSubmit={handleSearch} style={{ flex: 1, minWidth: 240 }}>
                    <input
                        className="search-input"
                        type="text"
                        placeholder="Search markets..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </form>

                <div className="filter-pills">
                    {['all', 'IPO', 'Acquisition', 'Shutdown'].map(cat => (
                        <button
                            key={cat}
                            className={`filter-pill ${category === cat ? 'active' : ''}`}
                            onClick={() => setCategory(cat)}
                        >
                            {cat === 'all' ? 'All' : cat}
                        </button>
                    ))}
                </div>

                <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="volume">By Volume</option>
                    <option value="newest">Newest</option>
                    <option value="closing">Closing Soon</option>
                </select>
            </div>

            {loading ? (
                <div className="loading-spinner"><div className="spinner" /></div>
            ) : markets.length === 0 ? (
                <div className="empty-state">
                    <div className="icon">🔍</div>
                    <h3>No markets found</h3>
                    <p>Try adjusting your filters or search query</p>
                </div>
            ) : (
                <div className="markets-grid">
                    {markets.map((market, i) => (
                        <Link
                            to={`/markets/${market.id}`}
                            key={market.id}
                            className={`market-card fade-in-up stagger-${Math.min(i + 1, 4)}`}
                        >
                            <div className="market-card-header">
                                <div className="market-startup-logo">
                                    {getStartupInitials(market.startup_name)}
                                </div>
                                <div className="market-card-info">
                                    <h3>{market.question}</h3>
                                    <div className="market-card-meta">
                                        <span className={`market-tag ${getCategoryClass(market.category)}`}>
                                            {market.category}
                                        </span>
                                        <span>{market.startup_name}</span>
                                        {market.industry && <span>• {market.industry}</span>}
                                    </div>
                                </div>
                            </div>

                            <div className="market-card-prices">
                                <div className="price-pill yes">
                                    <span className="label">Yes</span>
                                    {Math.round(market.yes_price * 100)}¢
                                </div>
                                <div className="price-pill no">
                                    <span className="label">No</span>
                                    {Math.round(market.no_price * 100)}¢
                                </div>
                            </div>

                            <div className="market-card-footer">
                                <span className="market-volume">Vol: {formatVolume(market.volume)}</span>
                                <span>Closes {formatDate(market.resolution_date)}</span>
                                {market.resolved && (
                                    <span className={`resolved-badge ${market.resolved_outcome}`}>
                                        Resolved: {market.resolved_outcome?.toUpperCase()}
                                    </span>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </main>
    );
}
