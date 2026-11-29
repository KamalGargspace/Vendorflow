import multer from 'multer';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

/**
 * Verify file magic bytes match claimed MIME type so renamed/spoofed files are rejected.
 */
export function hasValidMagicBytes(buffer, mimeType) {
  if (!buffer || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
}

export function createDocumentUploadMiddleware() {
  const env = getEnv();
  const maxBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;

  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxBytes,
      files: 1,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(
          new AppError(
            'Unsupported file type. Only PDF, PNG, and JPEG files are allowed.',
            400,
            'INVALID_FILE_TYPE',
          ),
        );
      }
      return cb(null, true);
    },
  });
}
