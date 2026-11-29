import { v2 as cloudinary } from 'cloudinary';
import { getEnv } from './env.js';

/**
 * Determine whether all Cloudinary credentials are configured.
 * @returns {boolean}
 */
export function isCloudinaryConfigured() {
  const env = getEnv();
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME?.trim() &&
      env.CLOUDINARY_API_KEY?.trim() &&
      env.CLOUDINARY_API_SECRET?.trim(),
  );
}

/**
 * Configure and return the Cloudinary client when credentials are present.
 */
export function configureCloudinary() {
  if (!isCloudinaryConfigured()) {
    return null;
  }
  const env = getEnv();
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}
