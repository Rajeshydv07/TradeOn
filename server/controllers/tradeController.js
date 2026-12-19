const User = require('../models/User');
const Trade = require('../models/Trade');
const { getQuote } = require('../services/stockService');
const { isMemoryMode } = require('../config/db');
const { store, genId } = require('../services/memoryStore');

const executeTrade = async (req, res) => {
  try {
    const { symbol, type, quantity } = req.body;
    const qty = Number(quantity);

    // check order type and symbol
    if (!symbol || (type !== 'BUY' && type !== 'SELL')) {
      return res.status(400).json({ message: 'Invalid symbol or order type' });
    }

    // check qty is a positive whole number
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive whole number' });
    }

    const quote = getQuote(symbol);
    if (!quote) {
      return res.status(404).json({ message: 'Stock not found' });
    }

    const total = +(quote.price * qty).toFixed(2);
    const upperSymbol = quote.symbol;
    let profit = 0;

    const user = isMemoryMode()
      ? store.users.find((u) => u._id === req.user.id)
      : await User.findById(req.user.id);

    if (!user) return res.status(404).json({ message: 'User not found' });

    const holdingIdx = user.holdings.findIndex((h) => h.symbol === upperSymbol);

    if (type === 'BUY') {
      // check balance
      if (user.cashBalance < total) {
        return res.status(400).json({ message: 'Not enough balance' });
      }
      user.cashBalance = +(user.cashBalance - total).toFixed(2);
      if (holdingIdx >= 0) {
        const existing = user.holdings[holdingIdx];
        const newQty = existing.quantity + qty;
        existing.avgPrice = +(((existing.avgPrice * existing.quantity) + total) / newQty).toFixed(2);
        existing.quantity = newQty;
      } else {
        user.holdings.push({ symbol: upperSymbol, quantity: qty, avgPrice: quote.price });
      }
    } else {
      if (holdingIdx < 0 || user.holdings[holdingIdx].quantity < qty) {
        return res.status(400).json({ message: 'Not enough shares' });
      }
      // calculate profit
      const avgBuyPrice = user.holdings[holdingIdx].avgPrice;
      profit = +((quote.price - avgBuyPrice) * qty).toFixed(2);

      user.cashBalance = +(user.cashBalance + total).toFixed(2);
      user.holdings[holdingIdx].quantity -= qty;
      if (user.holdings[holdingIdx].quantity === 0) {
        user.holdings.splice(holdingIdx, 1);
      }
    }

    if (isMemoryMode()) {
      const trade = {
        _id: genId(),
        userId: user._id,
        symbol: upperSymbol,
        type,
        quantity: qty,
        price: quote.price,
        total,
        profit,
        createdAt: new Date().toISOString(),
      };
      store.trades.unshift(trade);
      return res.status(201).json({ trade, cashBalance: user.cashBalance, holdings: user.holdings });
    }

    await user.save();
    const trade = await Trade.create({
      userId: user._id,
      symbol: upperSymbol,
      type,
      quantity: qty,
      price: quote.price,
      total,
      profit,
    });

    res.status(201).json({ trade, cashBalance: user.cashBalance, holdings: user.holdings });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getTradeHistory = async (req, res) => {
  try {
    if (isMemoryMode()) {
      const trades = store.trades.filter((t) => t.userId === req.user.id);
      return res.json(trades);
    }
    const trades = await Trade.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100);
    res.json(trades);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { executeTrade, getTradeHistory };
