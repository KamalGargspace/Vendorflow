import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ENV_PATH = path.resolve(__dirname, '../../.env');

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: BACKEND_ENV_PATH });
}

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_DOMAIN: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash'),
  GEMINI_FALLBACK_MODELS: z
    .string()
    .optional()
    .default('gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-4-hydrogen'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().max(50).default(10),
});

let cachedEnv = null;

/**
 * Validate and cache environment configuration at startup.
 * @returns {z.infer<typeof envSchema>}
 */
export function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Get validated environment config (lazy-loads in test contexts if needed).
 * @returns {z.infer<typeof envSchema>}
 */
export function getEnv() {
  if (!cachedEnv) {
    return loadEnv();
  }
  return cachedEnv;
}
