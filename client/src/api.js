const API_BASE = import.meta.env.VITE_API_URL || '/api';

const getHeaders = () => {
  const token = localStorage.getItem('tradeflow_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...getHeaders(), ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getMe: () => request('/auth/me'),
  getStocks: (q = '') => request(`/stocks${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getStockDetail: (symbol) => request(`/stocks/${encodeURIComponent(symbol)}`),
  getPortfolio: () => request('/portfolio'),
  executeTrade: (body) => request('/trades', { method: 'POST', body: JSON.stringify(body) }),
  getTrades: () => request('/trades'),
  getWatchlist: () => request('/watchlist'),
  addToWatchlist: (symbol) => request('/watchlist', { method: 'POST', body: JSON.stringify({ symbol }) }),
  removeFromWatchlist: (symbol) => request(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' }),
  getLeaderboard: () => request('/leaderboard'),
};
