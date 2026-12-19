import React, { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import PriceChart from './components/PriceChart';

const fmt = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n || 0);

function AuthScreen({ onAuth }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = isLogin
        ? await api.login({ email, password })
        : await api.register({ name, email, password });
      localStorage.setItem('tradeflow_token', data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setLoading(true);
    const demoEmail = 'demo@tradeflow.io';
    const demoPass = 'demo1234';
    try {
      const data = await api.login({ email: demoEmail, password: demoPass });
      localStorage.setItem('tradeflow_token', data.token);
      onAuth(data.user);
    } catch {
      try {
        const data = await api.register({ name: 'Demo Trader', email: demoEmail, password: demoPass });
        localStorage.setItem('tradeflow_token', data.token);
        onAuth(data.user);
      } catch (err) {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="brand" style={{ marginBottom: '1.25rem' }}>
          <span className="brand-dot" />
          <span>TradeFlow</span>
        </div>
        <h2 style={{ marginBottom: '0.35rem' }}>{isLogin ? 'Sign In' : 'Create Account'}</h2>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Practice Indian stocks with ₹10,00,000 virtual cash
        </p>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label>Full Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div className="form-group">
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <button
          type="button"
          className="btn btn-ghost"
          style={{ width: '100%', marginTop: '0.75rem' }}
          onClick={handleDemo}
          disabled={loading}
        >
          Try Demo (₹10L)
        </button>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.85rem', color: '#94a3b8' }}>
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <span
            style={{ color: '#3b82f6', cursor: 'pointer', fontWeight: 600 }}
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? 'Register' : 'Sign In'}
          </span>
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('terminal');
  const [stocks, setStocks] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('RELIANCE');
  const [stockDetail, setStockDetail] = useState(null);
  const [portfolio, setPortfolio] = useState({ cashBalance: 0, holdingsValue: 0, totalValue: 0, totalPnl: 0, realizedPnl: 0, holdings: [] });
  const [trades, setTrades] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [orderType, setOrderType] = useState('BUY');
  const [quantity, setQuantity] = useState(1);
  const [orderMsg, setOrderMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    const token = localStorage.getItem('tradeflow_token');
    if (token) {
      api.getMe().then(setUser).catch(() => localStorage.removeItem('tradeflow_token'));
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [stockList, port, tradeList, wl, detail, lb] = await Promise.all([
        api.getStocks(search),
        api.getPortfolio(),
        api.getTrades(),
        api.getWatchlist(),
        api.getStockDetail(selectedSymbol),
        api.getLeaderboard(),
      ]);
      setStocks(stockList);
      setPortfolio(port);
      setTrades(tradeList);
      setWatchlist(wl);
      setStockDetail(detail);
      setLeaderboard(lb);
    } catch (err) {
      console.error(err);
    }
  }, [user, search, selectedSymbol]);

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, [loadData]);

  const handleOrder = async (e) => {
    e.preventDefault();
    setOrderMsg({ type: '', text: '' });
    try {
      const res = await api.executeTrade({
        symbol: selectedSymbol,
        type: orderType,
        quantity: Number(quantity),
      });
      setOrderMsg({
        type: 'success',
        text: `${res.trade.type} ${res.trade.quantity} ${res.trade.symbol} @ ${fmt(res.trade.price)} executed`,
      });
      loadData();
    } catch (err) {
      setOrderMsg({ type: 'error', text: err.message });
    }
  };

  const toggleWatchlist = async (symbol) => {
    const inList = watchlist.some((w) => w.symbol === symbol);
    if (inList) await api.removeFromWatchlist(symbol);
    else await api.addToWatchlist(symbol);
    loadData();
  };

  const logout = () => {
    localStorage.removeItem('tradeflow_token');
    setUser(null);
  };

  if (!user) {
    return <AuthScreen onAuth={setUser} />;
  }

  const inWatchlist = watchlist.some((w) => w.symbol === selectedSymbol);
  const currentHolding = portfolio.holdings.find((h) => h.symbol === selectedSymbol);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          <span>TradeFlow</span>
        </div>

        <nav className="nav-tabs">
          <button className={`nav-tab ${tab === 'terminal' ? 'active' : ''}`} onClick={() => setTab('terminal')}>
            Market
          </button>
          <button className={`nav-tab ${tab === 'portfolio' ? 'active' : ''}`} onClick={() => setTab('portfolio')}>
            Portfolio ({portfolio.holdings.length})
          </button>
          <button className={`nav-tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
            Orders ({trades.length})
          </button>
          <button className={`nav-tab ${tab === 'leaderboard' ? 'active' : ''}`} onClick={() => setTab('leaderboard')}>
            Leaderboard
          </button>
        </nav>

        <div className="user-bar">
          <span style={{ color: '#94a3b8' }}>{user.name}</span>
          <button className="btn btn-ghost" onClick={logout}>Sign Out</button>
        </div>
      </header>

      <main className="container">
        <div className="stats-grid">
          <div className="card">
            <div className="stat-label">Total Portfolio Value</div>
            <div className="stat-value">{fmt(portfolio.totalValue)}</div>
          </div>
          <div className="card">
            <div className="stat-label">Available Cash</div>
            <div className="stat-value">{fmt(portfolio.cashBalance)}</div>
          </div>
          <div className="card">
            <div className="stat-label">Invested Value</div>
            <div className="stat-value">{fmt(portfolio.holdingsValue)}</div>
          </div>
          <div className="card">
            <div className="stat-label">Unrealized P&L</div>
            <div className={`stat-value ${portfolio.totalPnl >= 0 ? 'positive' : 'negative'}`}>
              {portfolio.totalPnl >= 0 ? '+' : ''}{fmt(portfolio.totalPnl)}
            </div>
          </div>
          <div className="card">
            <div className="stat-label">Realized P&L</div>
            <div className={`stat-value ${(portfolio.realizedPnl || 0) >= 0 ? 'positive' : 'negative'}`}>
              {(portfolio.realizedPnl || 0) >= 0 ? '+' : ''}{fmt(portfolio.realizedPnl || 0)}
            </div>
          </div>
        </div>

        {tab === 'terminal' && (
          <div className="main-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.35rem' }}>
                      {stockDetail?.symbol || selectedSymbol}{' '}
                      <span style={{ color: '#94a3b8', fontWeight: 400, fontSize: '0.95rem' }}>
                        {stockDetail?.name}
                      </span>
                    </h2>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginTop: '0.25rem' }}>
                      <span style={{ fontSize: '1.6rem', fontWeight: 700 }}>{fmt(stockDetail?.price)}</span>
                      {stockDetail && (
                        <span className={stockDetail.change >= 0 ? 'positive' : 'negative'} style={{ fontWeight: 600 }}>
                          {stockDetail.change >= 0 ? '+' : ''}{stockDetail.change} ({stockDetail.changePercent}%)
                        </span>
                      )}
                    </div>
                  </div>
                  <button className="btn btn-ghost" onClick={() => toggleWatchlist(selectedSymbol)}>
                    {inWatchlist ? '★ Watching' : '☆ Watch'}
                  </button>
                </div>

                <PriceChart
                  data={stockDetail?.history || []}
                  positive={(stockDetail?.change ?? 0) >= 0}
                />
              </div>

              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                  <h3>Market Quotes</h3>
                  <input
                    className="input"
                    style={{ maxWidth: 240 }}
                    placeholder="Search ticker or company..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="stock-list">
                  {stocks.map((s) => (
                    <div
                      key={s.symbol}
                      className={`stock-row ${s.symbol === selectedSymbol ? 'selected' : ''}`}
                      onClick={() => setSelectedSymbol(s.symbol)}
                    >
                      <div>
                        <strong>{s.symbol}</strong>{' '}
                        <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{s.name}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 600 }}>{fmt(s.price)}</div>
                        <div className={s.change >= 0 ? 'positive' : 'negative'} style={{ fontSize: '0.8rem' }}>
                          {s.change >= 0 ? '+' : ''}{s.changePercent}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="card">
                <h3 style={{ marginBottom: '1rem' }}>Buy / Sell — {selectedSymbol}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                  <button
                    type="button"
                    className={`btn ${orderType === 'BUY' ? 'btn-buy' : 'btn-ghost'}`}
                    onClick={() => setOrderType('BUY')}
                  >
                    Buy
                  </button>
                  <button
                    type="button"
                    className={`btn ${orderType === 'SELL' ? 'btn-sell' : 'btn-ghost'}`}
                    onClick={() => setOrderType('SELL')}
                  >
                    Sell
                  </button>
                </div>

                {orderMsg.text && (
                  <div className={orderMsg.type === 'error' ? 'error-banner' : 'success-banner'}>
                    {orderMsg.text}
                  </div>
                )}

                <form onSubmit={handleOrder}>
                  <div className="form-group">
                    <label>Shares</label>
                    <input
                      className="input"
                      type="number"
                      min="1"
                      step="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#94a3b8', marginBottom: '0.5rem' }}>
                    <span>Market Price</span>
                    <span>{fmt(stockDetail?.price)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: 600, marginBottom: '1rem' }}>
                    <span>Estimated Total</span>
                    <span>{fmt((stockDetail?.price || 0) * (Number(quantity) || 0))}</span>
                  </div>
                  {currentHolding && (
                    <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '0.75rem' }}>
                      Owned: {currentHolding.quantity} shares @ {fmt(currentHolding.avgPrice)}
                    </div>
                  )}
                  <button
                    className={`btn ${orderType === 'BUY' ? 'btn-buy' : 'btn-sell'}`}
                    style={{ width: '100%' }}
                  >
                    {orderType} {selectedSymbol}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3 style={{ marginBottom: '0.75rem' }}>Watchlist</h3>
                {watchlist.length === 0 ? (
                  <p style={{ color: '#94a3b8', fontSize: '0.88rem' }}>No symbols watched yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {watchlist.map((w) => (
                      <div
                        key={w.symbol}
                        className="stock-row"
                        onClick={() => setSelectedSymbol(w.symbol)}
                      >
                        <strong>{w.symbol}</strong>
                        <span className={w.change >= 0 ? 'positive' : 'negative'}>
                          {fmt(w.price)} ({w.changePercent}%)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'portfolio' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Current Holdings</h3>
            {portfolio.holdings.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>You have no open positions. Place a Buy order in the Terminal.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Shares</th>
                    <th>Avg Cost</th>
                    <th>Current Price</th>
                    <th>Market Value</th>
                    <th>P&L</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {portfolio.holdings.map((h) => (
                    <tr key={h.symbol}>
                      <td><strong>{h.symbol}</strong></td>
                      <td>{h.quantity}</td>
                      <td>{fmt(h.avgPrice)}</td>
                      <td>{fmt(h.currentPrice)}</td>
                      <td>{fmt(h.marketValue)}</td>
                      <td className={h.pnl >= 0 ? 'positive' : 'negative'}>
                        {h.pnl >= 0 ? '+' : ''}{fmt(h.pnl)} ({h.pnlPercent}%)
                      </td>
                      <td>
                        <button
                          className="btn btn-ghost"
                          onClick={() => {
                            setSelectedSymbol(h.symbol);
                            setOrderType('SELL');
                            setQuantity(h.quantity);
                            setTab('terminal');
                          }}
                        >
                          Trade
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Order History</h3>
            {trades.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>No trades executed yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Symbol</th>
                    <th>Shares</th>
                    <th>Price</th>
                    <th>Total</th>
                    <th>Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((t) => (
                    <tr key={t._id}>
                      <td style={{ color: '#94a3b8' }}>{new Date(t.createdAt).toLocaleString()}</td>
                      <td>
                        <span className={`badge ${t.type === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>
                          {t.type}
                        </span>
                      </td>
                      <td><strong>{t.symbol}</strong></td>
                      <td>{t.quantity}</td>
                      <td>{fmt(t.price)}</td>
                      <td>{fmt(t.total)}</td>
                      <td className={t.type === 'SELL' ? ((t.profit || 0) >= 0 ? 'positive' : 'negative') : ''}>
                        {t.type === 'SELL' ? `${(t.profit || 0) >= 0 ? '+' : ''}${fmt(t.profit || 0)}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'leaderboard' && (
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Top Traders (by Return %)</h3>
            {leaderboard.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>No traders yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Trader</th>
                    <th>Portfolio Value</th>
                    <th>Return %</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row, idx) => (
                    <tr key={idx}>
                      <td>#{idx + 1}</td>
                      <td><strong>{row.name}</strong></td>
                      <td>{fmt(row.totalValue)}</td>
                      <td className={row.returnPct >= 0 ? 'positive' : 'negative'}>
                        {row.returnPct >= 0 ? '+' : ''}{row.returnPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
