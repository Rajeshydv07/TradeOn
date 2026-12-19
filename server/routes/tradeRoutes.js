const express = require('express');
const { executeTrade, getTradeHistory } = require('../controllers/tradeController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.post('/', protect, executeTrade);
router.get('/', protect, getTradeHistory);

module.exports = router;
