const crypto = require('crypto');

const store = {
  users: [],
  trades: [],
  watchlists: [],
};

const genId = () => crypto.randomBytes(12).toString('hex');

module.exports = { store, genId };
