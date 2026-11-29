import { z } from 'zod';
import { DOCUMENT_TYPES } from '../models/Document.js';

export const uploadDocumentBodySchema = z.object({
  documentType: z.enum(DOCUMENT_TYPES).default('other'),
});
