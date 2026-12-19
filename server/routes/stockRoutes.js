const express = require('express');
const { getStocks, getStockDetail } = require('../controllers/stockController');

const router = express.Router();
router.get('/', getStocks);
router.get('/:symbol', getStockDetail);

module.exports = router;
