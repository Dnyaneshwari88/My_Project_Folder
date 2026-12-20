const mongoose = require('mongoose');

/**
 * Connects to MongoDB using MONGO_URI.
 * Note: This application strictly uses ONLY TWO MongoDB collections:
 *   1. `users` - user accounts and profile metadata
 *   2. `posts` - posts with embedded likes (including usernames) and comments (including usernames)
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Please configure it in your .env file.');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;
