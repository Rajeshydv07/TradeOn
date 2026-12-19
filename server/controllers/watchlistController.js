const Watchlist = require('../models/Watchlist');
const { getQuote } = require('../services/stockService');
const { isMemoryMode } = require('../config/db');
const { store } = require('../services/memoryStore');

const getWatchlist = async (req, res) => {
  try {
    let symbols = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'];
    if (isMemoryMode()) {
      let wl = store.watchlists.find((w) => w.userId === req.user.id);
      if (!wl) {
        wl = { userId: req.user.id, symbols };
        store.watchlists.push(wl);
      }
      symbols = wl.symbols;
    } else {
      let wl = await Watchlist.findOne({ userId: req.user.id });
      if (!wl) wl = await Watchlist.create({ userId: req.user.id });
      symbols = wl.symbols;
    }

    const items = symbols.map((sym) => getQuote(sym)).filter(Boolean);
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const addToWatchlist = async (req, res) => {
  try {
    const symbol = (req.body.symbol || '').toUpperCase().trim();
    if (!symbol || !getQuote(symbol)) {
      return res.status(404).json({ message: 'Valid stock symbol required' });
    }

    if (isMemoryMode()) {
      let wl = store.watchlists.find((w) => w.userId === req.user.id);
      if (!wl) {
        wl = { userId: req.user.id, symbols: [] };
        store.watchlists.push(wl);
      }
      if (!wl.symbols.includes(symbol)) wl.symbols.push(symbol);
      return res.json(wl.symbols);
    }

    let wl = await Watchlist.findOne({ userId: req.user.id });
    if (!wl) wl = await Watchlist.create({ userId: req.user.id, symbols: [symbol] });
    else if (!wl.symbols.includes(symbol)) {
      wl.symbols.push(symbol);
      await wl.save();
    }
    res.json(wl.symbols);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const removeFromWatchlist = async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    if (isMemoryMode()) {
      const wl = store.watchlists.find((w) => w.userId === req.user.id);
      if (wl) wl.symbols = wl.symbols.filter((s) => s !== symbol);
      return res.json(wl ? wl.symbols : []);
    }

    const wl = await Watchlist.findOne({ userId: req.user.id });
    if (wl) {
      wl.symbols = wl.symbols.filter((s) => s !== symbol);
      await wl.save();
    }
    res.json(wl ? wl.symbols : []);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { getWatchlist, addToWatchlist, removeFromWatchlist };
