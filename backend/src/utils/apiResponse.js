/**
 * Standard application error with HTTP status code and machine-readable code.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {string} [code='INTERNAL_ERROR']
   * @param {unknown} [details=null]
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Wrap async Express handlers so rejected promises reach centralized error middleware.
 * @param {Function} fn
 * @returns {Function}
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Send consistent JSON success response.
 * @param {import('express').Response} res
 * @param {unknown} data
 * @param {number} [statusCode=200]
 * @param {string} [message]
 * @param {object} [meta]
 */
export function sendSuccess(res, data, statusCode = 200, message, meta) {
  const payload = {
    success: true,
    data,
  };
  if (message) payload.message = message;
  if (meta) payload.meta = meta;
  return res.status(statusCode).json(payload);
}
