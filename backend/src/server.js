import { loadEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { configureCloudinary, isCloudinaryConfigured } from './config/cloudinary.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  const env = loadEnv();

  if (!env.GEMINI_API_KEY) {
    logger.warn('GEMINI_API_KEY is not set; AI analysis stage will report unavailable');
  }
  if (!isCloudinaryConfigured()) {
    logger.warn('Cloudinary credentials not configured; using development local file storage fallback');
  } else {
    configureCloudinary();
  }

  await connectDatabase(env.MONGODB_URI);

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`VendorFlow backend listening on port ${env.PORT}`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start backend server', { message: err.message });
  process.exit(1);
});
