const REDACTED_KEYS = new Set([
  'password',
  'jwt_secret',
  'token',
  'idtoken',
  'authorization',
  'cookie',
  'apikey',
  'gemini_api_key',
  'cloudinary_api_secret',
  'bankaccountnumber',
  'taxid',
]);

/**
 * Recursively redact sensitive fields before logging.
 * @param {unknown} value
 * @returns {unknown}
 */
export function sanitizeForLog(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitizeForLog);
  if (typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (REDACTED_KEYS.has(key.toLowerCase())) {
        clean[key] = '[REDACTED]';
      } else {
        clean[key] = sanitizeForLog(val);
      }
    }
    return clean;
  }
  return value;
}

export const logger = {
  info(message, meta) {
    if (process.env.NODE_ENV === 'test') return;
    const payload = meta ? ` ${JSON.stringify(sanitizeForLog(meta))}` : '';
    console.log(`[INFO] ${new Date().toISOString()} ${message}${payload}`);
  },
  warn(message, meta) {
    if (process.env.NODE_ENV === 'test') return;
    const payload = meta ? ` ${JSON.stringify(sanitizeForLog(meta))}` : '';
    console.warn(`[WARN] ${new Date().toISOString()} ${message}${payload}`);
  },
  error(message, meta) {
    if (process.env.NODE_ENV === 'test') return;
    const payload = meta ? ` ${JSON.stringify(sanitizeForLog(meta))}` : '';
    console.error(`[ERROR] ${new Date().toISOString()} ${message}${payload}`);
  },
};
