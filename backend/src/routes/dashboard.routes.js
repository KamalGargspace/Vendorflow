import { Router } from 'express';
import { getActivity, getStats } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', getStats);
router.get('/activity', getActivity);

export default router;
