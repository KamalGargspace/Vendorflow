import { Router } from 'express';
import { deleteDocument, getDocument } from '../controllers/document.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/:id', getDocument);
router.delete('/:id', deleteDocument);

export default router;
