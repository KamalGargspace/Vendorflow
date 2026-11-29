import { Router } from 'express';
import { getWorkflowRun, listWorkflowRuns } from '../controllers/workflow.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listWorkflowRuns);
router.get('/:id', getWorkflowRun);

export default router;
