const { getAllQuotes, getQuote, searchStocks, getHistory } = require('../services/stockService');

const getStocks = (req, res) => {
  const { q } = req.query;
  const results = q ? searchStocks(q) : getAllQuotes();
  res.json(results);
};

const getStockDetail = (req, res) => {
  const { symbol } = req.params;
  const quote = getQuote(symbol);
  if (!quote) {
    return res.status(404).json({ message: `Stock ${symbol.toUpperCase()} not found` });
  }
  const history = getHistory(symbol);
  res.json({ ...quote, history });
};

module.exports = { getStocks, getStockDetail };
