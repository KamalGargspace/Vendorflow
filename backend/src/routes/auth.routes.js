import { Router } from 'express';
import { getCurrentUser, googleLogin, logout } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { googleAuthSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/google', authRateLimiter, validateBody(googleAuthSchema), googleLogin);
router.get('/me', requireAuth, getCurrentUser);
router.post('/logout', logout);

export default router;
