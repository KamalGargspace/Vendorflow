import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} uri
 */
export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  logger.info('Connected to MongoDB');
}

/**
 * Gracefully close MongoDB connection.
 */
export async function disconnectDatabase() {
  await mongoose.disconnect();
}
