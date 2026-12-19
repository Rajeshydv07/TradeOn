const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Watchlist = require('../models/Watchlist');
const { isMemoryMode } = require('../config/db');
const { store, genId } = require('../services/memoryStore');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkey_tradeflow', {
    expiresIn: '7d',
  });

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(password, 10);

    if (isMemoryMode()) {
      const exists = store.users.find((u) => u.email === normalizedEmail);
      if (exists) {
        return res.status(400).json({ message: 'User already exists' });
      }
      const user = {
        _id: genId(),
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        cashBalance: 1000000,
        holdings: [],
      };
      store.users.push(user);
      store.watchlists.push({ userId: user._id, symbols: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY'] });
      return res.status(201).json({
        token: signToken(user._id),
        user: { id: user._id, name: user.name, email: user.email, cashBalance: user.cashBalance },
      });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });
    await Watchlist.create({ userId: user._id });

    res.status(201).json({
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, cashBalance: user.cashBalance },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const normalizedEmail = email.toLowerCase().trim();

    if (isMemoryMode()) {
      const user = store.users.find((u) => u.email === normalizedEmail);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      return res.json({
        token: signToken(user._id),
        user: { id: user._id, name: user.name, email: user.email, cashBalance: user.cashBalance },
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, cashBalance: user.cashBalance },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getMe = async (req, res) => {
  try {
    if (isMemoryMode()) {
      const user = store.users.find((u) => u._id === req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });
      return res.json({
        id: user._id,
        name: user.name,
        email: user.email,
        cashBalance: user.cashBalance,
      });
    }

    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      cashBalance: user.cashBalance,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { register, login, getMe };
