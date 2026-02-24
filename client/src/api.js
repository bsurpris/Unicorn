const API_BASE = '/api';

async function request(endpoint, options = {}) {
    const token = localStorage.getItem('unicorn_token');
    const headers = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
}

export const api = {
    // Auth
    login: (username, password) =>
        request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    register: (username, email, password) =>
        request('/auth/register', { method: 'POST', body: JSON.stringify({ username, email, password }) }),
    getProfile: () => request('/auth/me'),

    // Markets
    getMarkets: (params = {}) => {
        const query = new URLSearchParams(params).toString();
        return request(`/markets${query ? `?${query}` : ''}`);
    },
    getMarket: (id) => request(`/markets/${id}`),
    createMarket: (data) =>
        request('/markets', { method: 'POST', body: JSON.stringify(data) }),
    trade: (marketId, outcome, shares) =>
        request(`/markets/${marketId}/trade`, { method: 'POST', body: JSON.stringify({ outcome, shares }) }),
    resolveMarket: (marketId, outcome) =>
        request(`/markets/${marketId}/resolve`, { method: 'POST', body: JSON.stringify({ outcome }) }),

    // Portfolio
    getPortfolio: () => request('/portfolio'),
    getTrades: () => request('/portfolio/trades'),

    // Leaderboard
    getLeaderboard: () => request('/leaderboard'),
};
