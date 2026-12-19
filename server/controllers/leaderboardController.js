const User = require('../models/User');
const { getQuote } = require('../services/stockService');
const { isMemoryMode } = require('../config/db');
const { store } = require('../services/memoryStore');

const START_BALANCE = 1000000;

const getLeaderboard = async (req, res) => {
  try {
    const users = isMemoryMode()
      ? store.users
      : await User.find().select('name cashBalance holdings');

    const rows = users.map((user) => {
      let holdingsValue = 0;
      for (const h of user.holdings) {
        const quote = getQuote(h.symbol);
        const price = quote ? quote.price : h.avgPrice;
        holdingsValue += price * h.quantity;
      }

      const totalValue = +(user.cashBalance + holdingsValue).toFixed(2);
      const returnPct = +(((totalValue - START_BALANCE) / START_BALANCE) * 100).toFixed(2);

      return {
        name: user.name,
        totalValue,
        returnPct,
      };
    });

    // sort highest return first and take top 10
    rows.sort((a, b) => b.returnPct - a.returnPct);
    res.json(rows.slice(0, 10));
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getLeaderboard };
