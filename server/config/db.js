const mongoose = require('mongoose');

let useMemoryStore = false;

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('your_mongodb_connection_string')) {
    console.log('MONGO_URI not configured. Running with in-memory store.');
    useMemoryStore = true;
    return;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    console.log('MongoDB connected successfully.');
  } catch (err) {
    console.warn(`MongoDB connection failed (${err.message}). Falling back to in-memory store.`);
    useMemoryStore = true;
  }
};

const isMemoryMode = () => useMemoryStore;

module.exports = { connectDB, isMemoryMode };
