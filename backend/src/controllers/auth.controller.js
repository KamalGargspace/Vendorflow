import {
  AUTH_COOKIE_NAME,
  getSessionCookieOptions,
  serializeUser,
  signSessionToken,
  upsertGoogleUser,
  verifyGoogleIdToken,
} from '../services/auth.service.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

export const googleLogin = asyncHandler(async (req, res) => {
  const { idToken } = req.body;
  const googleProfile = await verifyGoogleIdToken(idToken);
  const user = await upsertGoogleUser(googleProfile);
  const token = signSessionToken(user);

  res.cookie(AUTH_COOKIE_NAME, token, getSessionCookieOptions());

  logger.info('User authenticated via Google', { userId: user._id.toString() });

  return sendSuccess(res, { user: serializeUser(user) }, 200, 'Signed in successfully');
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user });
});

export const logout = asyncHandler(async (_req, res) => {
  const cookieOptions = getSessionCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: cookieOptions.httpOnly,
    secure: cookieOptions.secure,
    sameSite: cookieOptions.sameSite,
    path: cookieOptions.path,
    ...(cookieOptions.domain ? { domain: cookieOptions.domain } : {}),
  });

  return sendSuccess(res, { loggedOut: true }, 200, 'Signed out successfully');
});
