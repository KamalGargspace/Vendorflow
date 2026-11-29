import { z } from 'zod';
import { DOCUMENT_TYPES } from '../models/Document.js';
import { DEFAULT_REQUIRED_DOCUMENTS } from '../models/Vendor.js';

const optionalEmail = z
  .string()
  .trim()
  .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Contact email must be a valid email address',
  });

export const createVendorSchema = z.object({
  companyName: z.string().trim().min(2, 'Company name must be at least 2 characters').max(150),
  country: z.string().trim().min(2, 'Country code is required').max(60).transform((v) => v.toUpperCase()),
  registrationNumber: z.string().trim().max(80).optional().default(''),
  taxId: z.string().trim().max(80).optional().default(''),
  contactName: z.string().trim().max(120).optional().default(''),
  contactEmail: optionalEmail.optional().default(''),
  bankAccountName: z.string().trim().max(150).optional().default(''),
  bankAccountNumber: z.string().trim().max(60).optional().default(''),
  bankName: z.string().trim().max(120).optional().default(''),
  requiredDocuments: z
    .array(z.enum(DOCUMENT_TYPES))
    .min(1, 'Select at least one required document')
    .optional()
    .default(DEFAULT_REQUIRED_DOCUMENTS),
});

export const updateVendorSchema = createVendorSchema.partial();

export const listVendorsQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  status: z.enum(['all', 'approved', 'pending', 'rejected']).optional().default('all'),
  riskLevel: z.enum(['all', 'low', 'medium', 'high']).optional().default('all'),
  country: z.string().trim().optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});
