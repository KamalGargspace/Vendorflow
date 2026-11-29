import { User } from '../models/User.js';
import { AUTH_COOKIE_NAME, verifySessionToken } from '../services/auth.service.js';
import { AppError, asyncHandler } from '../utils/apiResponse.js';

/**
 * Require a valid HTTP-only JWT session cookie and attach the verified MongoDB user to req.user.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const payload = verifySessionToken(token);
  const userId = typeof payload?.sub === 'string' ? payload.sub : null;
  if (!userId) {
    throw new AppError('Invalid session payload', 401, 'INVALID_SESSION');
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('Authenticated user account not found', 401, 'USER_NOT_FOUND');
  }

  req.user = {
    id: user._id.toString(),
    _id: user._id,
    googleId: user.googleId,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
  };

  next();
});
