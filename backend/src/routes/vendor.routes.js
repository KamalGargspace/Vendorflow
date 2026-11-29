import { Router } from 'express';
import {
  createVendor,
  deleteVendor,
  getVendor,
  getVendorAuditLogs,
  listVendors,
  updateVendor,
} from '../controllers/vendor.controller.js';
import { getVendorDocuments, uploadDocument } from '../controllers/document.controller.js';
import { processVendorOnboarding } from '../controllers/workflow.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/rateLimit.middleware.js';
import { createDocumentUploadMiddleware } from '../middleware/upload.middleware.js';
import { validateBody, validateQuery } from '../middleware/validate.middleware.js';
import {
  createVendorSchema,
  listVendorsQuerySchema,
  updateVendorSchema,
} from '../validators/vendor.validator.js';

const router = Router();
const upload = createDocumentUploadMiddleware();

router.use(requireAuth);

router.post('/', validateBody(createVendorSchema), createVendor);
router.get('/', validateQuery(listVendorsQuerySchema), listVendors);
router.get('/:id', getVendor);
router.patch('/:id', validateBody(updateVendorSchema), updateVendor);
router.delete('/:id', deleteVendor);

router.post('/:id/documents', upload.single('file'), uploadDocument);
router.get('/:id/documents', getVendorDocuments);
router.post('/:id/process', aiRateLimiter, processVendorOnboarding);
router.get('/:id/audit-logs', getVendorAuditLogs);

export default router;
