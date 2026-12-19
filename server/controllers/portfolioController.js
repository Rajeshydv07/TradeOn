const User = require('../models/User');
const Trade = require('../models/Trade');
const { getQuote } = require('../services/stockService');
const { isMemoryMode } = require('../config/db');
const { store } = require('../services/memoryStore');

const getPortfolio = async (req, res) => {
  try {
    const user = isMemoryMode()
      ? store.users.find((u) => u._id === req.user.id)
      : await User.findById(req.user.id).select('-password');

    if (!user) return res.status(404).json({ message: 'User not found' });

    let holdingsValue = 0;
    let totalCostBasis = 0;

    const enrichedHoldings = user.holdings.map((h) => {
      const quote = getQuote(h.symbol);
      const currentPrice = quote ? quote.price : h.avgPrice;
      const marketValue = +(currentPrice * h.quantity).toFixed(2);
      const costBasis = +(h.avgPrice * h.quantity).toFixed(2);
      const pnl = +(marketValue - costBasis).toFixed(2);
      const pnlPercent = costBasis > 0 ? +((pnl / costBasis) * 100).toFixed(2) : 0;

      holdingsValue += marketValue;
      totalCostBasis += costBasis;

      return {
        symbol: h.symbol,
        name: quote ? quote.name : h.symbol,
        quantity: h.quantity,
        avgPrice: h.avgPrice,
        currentPrice,
        marketValue,
        pnl,
        pnlPercent,
      };
    });

    const totalValue = +(user.cashBalance + holdingsValue).toFixed(2);
    const totalPnl = +(holdingsValue - totalCostBasis).toFixed(2);

    // sum realized profit from sell orders
    const trades = isMemoryMode()
      ? store.trades.filter((t) => t.userId === req.user.id && t.type === 'SELL')
      : await Trade.find({ userId: req.user.id, type: 'SELL' });

    let realizedPnl = 0;
    for (const t of trades) {
      realizedPnl += t.profit || 0;
    }

    res.json({
      cashBalance: user.cashBalance,
      holdingsValue: +holdingsValue.toFixed(2),
      totalValue,
      totalPnl,
      realizedPnl: +realizedPnl.toFixed(2),
      holdings: enrichedHoldings,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { getPortfolio };
