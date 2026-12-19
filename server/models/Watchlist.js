const mongoose = require('mongoose');

const watchlistSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    symbols: { type: [String], default: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Watchlist', watchlistSchema);
