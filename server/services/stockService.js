const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 5 });

const BASE_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries Ltd.', sector: 'Energy & Retail', basePrice: 1285.50 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', sector: 'IT Services', basePrice: 4180.20 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd.', sector: 'Banking', basePrice: 1745.80 },
  { symbol: 'INFY', name: 'Infosys Ltd.', sector: 'IT Services', basePrice: 1892.40 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd.', sector: 'Banking', basePrice: 1296.10 },
  { symbol: 'SBIN', name: 'State Bank of India', sector: 'Banking', basePrice: 842.65 },
  { symbol: 'TATAMOTORS', name: 'Tata Motors Ltd.', sector: 'Automotive', basePrice: 794.30 },
  { symbol: 'WIPRO', name: 'Wipro Ltd.', sector: 'IT Services', basePrice: 562.75 },
  { symbol: 'ITC', name: 'ITC Ltd.', sector: 'FMCG', basePrice: 472.40 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd.', sector: 'Telecom', basePrice: 1618.90 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd.', sector: 'Finance', basePrice: 7120.50 },
  { symbol: 'NIFTY50', name: 'NIFTY 50 Index ETF', sector: 'Index ETF', basePrice: 245.80 },
];

const livePrices = new Map();
BASE_STOCKS.forEach((s) => {
  livePrices.set(s.symbol, {
    ...s,
    price: s.basePrice,
    open: s.basePrice,
    high: +(s.basePrice * 1.012).toFixed(2),
    low: +(s.basePrice * 0.988).toFixed(2),
    volume: Math.floor(10000000 + Math.random() * 45000000),
  });
});

// Subtle random walk tick
const tickPrices = () => {
  livePrices.forEach((stock, symbol) => {
    const deltaPct = (Math.random() - 0.495) * 0.006;
    const nextPrice = Math.max(1, +(stock.price * (1 + deltaPct)).toFixed(2));
    stock.price = nextPrice;
    if (nextPrice > stock.high) stock.high = nextPrice;
    if (nextPrice < stock.low) stock.low = nextPrice;
    stock.change = +(nextPrice - stock.open).toFixed(2);
    stock.changePercent = +(((nextPrice - stock.open) / stock.open) * 100).toFixed(2);
    livePrices.set(symbol, stock);
  });
};

// Initialize change fields
tickPrices();

const getAllQuotes = () => {
  const cached = cache.get('all_quotes');
  if (cached) return cached;
  tickPrices();
  const list = Array.from(livePrices.values());
  cache.set('all_quotes', list);
  return list;
};

const getQuote = (symbol) => {
  const upper = symbol.toUpperCase();
  getAllQuotes();
  return livePrices.get(upper) || null;
};

const searchStocks = (query) => {
  const q = (query || '').trim().toLowerCase();
  const all = getAllQuotes();
  if (!q) return all;
  return all.filter(
    (s) => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
  );
};

const getHistory = (symbol, points = 30) => {
  const stock = getQuote(symbol);
  if (!stock) return [];
  const series = [];
  let current = stock.open;
  const now = Date.now();
  for (let i = points; i >= 1; i--) {
    const step = (Math.random() - 0.49) * (stock.open * 0.008);
    current = Math.max(1, +(current + step).toFixed(2));
    series.push({
      time: new Date(now - i * 15 * 60000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      price: current,
    });
  }
  series.push({
    time: 'Now',
    price: stock.price,
  });
  return series;
};

module.exports = { getAllQuotes, getQuote, searchStocks, getHistory };
