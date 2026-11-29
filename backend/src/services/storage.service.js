import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { configureCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

function uploadBufferToCloudinary(cloudinary, buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err || !result) {
        return reject(err || new Error('Cloudinary upload failed without result'));
      }
      return resolve(result);
    });
    stream.end(buffer);
  });
}

/**
 * Store an uploaded file privately in Cloudinary (or local dev fallback).
 */
export async function storePrivateFile({ userId, vendorId, file }) {
  const env = getEnv();
  const safeExt =
    file.mimetype === 'application/pdf'
      ? 'pdf'
      : file.mimetype === 'image/png'
        ? 'png'
        : 'jpg';
  const uniqueId = `${Date.now()}-${crypto.randomUUID()}`;

  if (isCloudinaryConfigured()) {
    const cloudinary = configureCloudinary();
    const resourceType = file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const publicId = `vendorflow/${userId}/${vendorId}/${uniqueId}`;

    try {
      const result = await uploadBufferToCloudinary(cloudinary, file.buffer, {
        public_id: publicId,
        resource_type: resourceType,
        type: 'authenticated',
        format: resourceType === 'raw' ? safeExt : undefined,
        overwrite: false,
      });

      return {
        storageProvider: 'cloudinary',
        storageKey: result.public_id,
        cloudinaryResourceType: result.resource_type || resourceType,
      };
    } catch (err) {
      logger.error('Cloudinary upload failed', { message: err.message });
      throw new AppError('Failed to upload document to private cloud storage', 502, 'STORAGE_UPLOAD_FAILED');
    }
  }

  if (env.NODE_ENV === 'production') {
    throw new AppError(
      'Private cloud storage (Cloudinary) is not configured for production',
      500,
      'STORAGE_NOT_CONFIGURED',
    );
  }

  const relativeKey = path.join(String(userId), String(vendorId), `${uniqueId}.${safeExt}`);
  const absolutePath = path.join(LOCAL_UPLOADS_ROOT, relativeKey);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, file.buffer);

  return {
    storageProvider: 'local',
    storageKey: relativeKey,
    cloudinaryResourceType: 'raw',
  };
}

/**
 * Generate a temporary authorized access descriptor for an owned document.
 */
export async function getAuthorizedFileAccess(doc) {
  if (doc.storageProvider === 'cloudinary') {
    const cloudinary = configureCloudinary();
    if (!cloudinary) {
      throw new AppError('Cloudinary configuration unavailable', 500, 'STORAGE_NOT_CONFIGURED');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 120;
    const format =
      doc.mimeType === 'application/pdf'
        ? 'pdf'
        : doc.mimeType === 'image/png'
          ? 'png'
          : 'jpg';

    const signedUrl = cloudinary.utils.private_download_url(doc.storageKey, format, {
      resource_type: doc.cloudinaryResourceType || 'raw',
      type: 'authenticated',
      expires_at: expiresAt,
      attachment: false,
    });

    return {
      mode: 'redirect',
      url: signedUrl,
      expiresInSeconds: 120,
    };
  }

  const resolvedPath = path.resolve(LOCAL_UPLOADS_ROOT, doc.storageKey);
  if (!resolvedPath.startsWith(LOCAL_UPLOADS_ROOT + path.sep)) {
    throw new AppError('Invalid local storage path', 400, 'INVALID_STORAGE_KEY');
  }

  return {
    mode: 'local',
    filePath: resolvedPath,
    expiresInSeconds: null,
  };
}

/**
 * Delete a stored file from Cloudinary or local dev storage.
 */
export async function deleteStoredFile(doc) {
  if (!doc?.storageKey) return;

  if (doc.storageProvider === 'cloudinary') {
    const cloudinary = configureCloudinary();
    if (!cloudinary) return;
    try {
      await cloudinary.uploader.destroy(doc.storageKey, {
        resource_type: doc.cloudinaryResourceType || 'raw',
        type: 'authenticated',
      });
    } catch (err) {
      logger.warn('Failed to delete Cloudinary asset', { message: err.message });
    }
    return;
  }

  const resolvedPath = path.resolve(LOCAL_UPLOADS_ROOT, doc.storageKey);
  if (resolvedPath.startsWith(LOCAL_UPLOADS_ROOT + path.sep)) {
    await fs.unlink(resolvedPath).catch(() => {});
  }
}
