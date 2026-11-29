import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';

export const AUTH_COOKIE_NAME = 'vendorflow_session';

let oauthClient = null;
let lastClientId = '';

function getOAuthClient() {
  const { GOOGLE_CLIENT_ID } = getEnv();
  if (!oauthClient || lastClientId !== GOOGLE_CLIENT_ID) {
    oauthClient = new OAuth2Client(GOOGLE_CLIENT_ID);
    lastClientId = GOOGLE_CLIENT_ID;
  }
  return oauthClient;
}

/**
 * Verify Google ID token using google-auth-library and return verified identity claims.
 * @param {string} idToken
 */
export async function verifyGoogleIdToken(idToken) {
  const { GOOGLE_CLIENT_ID } = getEnv();
  try {
    const ticket = await getOAuthClient().verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      throw new AppError('Google token is missing required identity claims', 401, 'INVALID_GOOGLE_TOKEN');
    }
    if (payload.email_verified === false) {
      throw new AppError('Google account email must be verified', 401, 'EMAIL_NOT_VERIFIED');
    }
    return {
      googleId: payload.sub,
      email: payload.email,
      name: payload.name || payload.email.split('@')[0],
      avatar: payload.picture || '',
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Google ID token verification failed', 401, 'INVALID_GOOGLE_TOKEN');
  }
}

/**
 * Find or create MongoDB user keyed by Google's immutable `sub` claim.
 */
export async function upsertGoogleUser(googleProfile) {
  const user = await User.findOneAndUpdate(
    { googleId: googleProfile.googleId },
    {
      $set: {
        name: googleProfile.name,
        email: googleProfile.email,
        avatar: googleProfile.avatar,
      },
      $setOnInsert: {
        googleId: googleProfile.googleId,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
    },
  );
  return user;
}

/**
 * Issue signed application JWT for an authenticated MongoDB user.
 */
export function signSessionToken(user) {
  const env = getEnv();
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );
}

/**
 * Verify application JWT from HTTP-only session cookie.
 */
export function verifySessionToken(token) {
  const env = getEnv();
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError('Session is invalid or expired', 401, 'INVALID_SESSION');
  }
}

/**
 * Build HTTP-only cookie options for the active environment.
 */
export function getSessionCookieOptions() {
  const env = getEnv();
  const isProd = env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
  if (env.COOKIE_DOMAIN) {
    options.domain = env.COOKIE_DOMAIN;
  }
  return options;
}

export function serializeUser(user) {
  return {
    id: user._id.toString(),
    googleId: user.googleId,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    createdAt: user.createdAt,
  };
}
