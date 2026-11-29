import { Router } from 'express';
import mongoose from 'mongoose';
import { getEnv } from '../config/env.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  const env = getEnv();
  const dbReady = mongoose.connection.readyState === 1;

  return sendSuccess(res, {
    status: dbReady ? 'ok' : 'degraded',
    service: 'vendorflow-backend',
    environment: env.NODE_ENV,
    database: dbReady ? 'connected' : 'disconnected',
    storageProvider: isCloudinaryConfigured() ? 'cloudinary' : 'local-dev',
    geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
    geminiModel: env.GEMINI_MODEL,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

export default router;
