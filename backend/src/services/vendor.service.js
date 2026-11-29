import { Vendor } from '../models/Vendor.js';
import { Document } from '../models/Document.js';
import { WorkflowRun } from '../models/WorkflowRun.js';
import { AuditLog } from '../models/AuditLog.js';
import { findOwnedVendorOrFail } from '../middleware/ownership.middleware.js';
import { recordAuditLog } from './audit.service.js';
import { deleteStoredFile } from './storage.service.js';

/**
 * Mask sensitive numeric identifiers for safe API list responses.
 */
export function maskSensitiveValue(value, visibleDigits = 4) {
  if (!value) return '';
  const trimmed = String(value).trim();
  if (trimmed.length <= visibleDigits) return '*'.repeat(trimmed.length);
  return `${'*'.repeat(Math.max(4, trimmed.length - visibleDigits))}${trimmed.slice(-visibleDigits)}`;
}

export function serializeVendor(vendorDoc, { includeSensitive = false } = {}) {
  const v = typeof vendorDoc.toObject === 'function' ? vendorDoc.toObject() : vendorDoc;
  return {
    id: v._id.toString(),
    userId: v.userId.toString(),
    companyName: v.companyName,
    country: v.country,
    registrationNumber: v.registrationNumber,
    taxId: includeSensitive ? v.taxId : maskSensitiveValue(v.taxId),
    taxIdMasked: maskSensitiveValue(v.taxId),
    contactName: v.contactName,
    contactEmail: v.contactEmail,
    bankAccountName: v.bankAccountName,
    bankAccountNumber: includeSensitive ? v.bankAccountNumber : maskSensitiveValue(v.bankAccountNumber),
    bankAccountNumberMasked: maskSensitiveValue(v.bankAccountNumber),
    bankName: v.bankName,
    requiredDocuments: v.requiredDocuments,
    status: v.status,
    riskLevel: v.riskLevel,
    validationResults: v.validationResults,
    aiAnalysis: v.aiAnalysis,
    rejectionReason: v.rejectionReason,
    decisionExplanation: v.decisionExplanation,
    followUpMessage: v.followUpMessage,
    lastWorkflowRunId: v.lastWorkflowRunId ? v.lastWorkflowRunId.toString() : null,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  };
}

export async function createVendor(userId, payload) {
  const vendor = await Vendor.create({
    ...payload,
    userId,
    status: 'pending',
    riskLevel: 'medium',
  });

  await recordAuditLog({
    userId,
    vendorId: vendor._id,
    action: 'VENDOR_CREATED',
    description: `Created vendor profile for ${vendor.companyName}`,
    metadata: { country: vendor.country },
  });

  return serializeVendor(vendor, { includeSensitive: true });
}

export async function listVendors(userId, query) {
  const filter = { userId };

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (query.riskLevel && query.riskLevel !== 'all') {
    filter.riskLevel = query.riskLevel;
  }
  if (query.country) {
    filter.country = query.country.toUpperCase();
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { companyName: regex },
      { contactName: regex },
      { contactEmail: regex },
      { registrationNumber: regex },
    ];
  }

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Vendor.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Vendor.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => serializeVendor(item, { includeSensitive: false })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getVendorById(userId, vendorId) {
  const vendor = await findOwnedVendorOrFail(vendorId, userId);
  return serializeVendor(vendor, { includeSensitive: true });
}

export async function updateVendor(userId, vendorId, payload) {
  const vendor = await findOwnedVendorOrFail(vendorId, userId);

  const updatableFields = [
    'companyName',
    'country',
    'registrationNumber',
    'taxId',
    'contactName',
    'contactEmail',
    'bankAccountName',
    'bankAccountNumber',
    'bankName',
    'requiredDocuments',
  ];

  const changedFields = [];
  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      vendor[field] = payload[field];
      changedFields.push(field);
    }
  }

  await vendor.save();

  if (changedFields.length > 0) {
    await recordAuditLog({
      userId,
      vendorId: vendor._id,
      action: 'VENDOR_UPDATED',
      description: `Updated vendor profile fields: ${changedFields.join(', ')}`,
      metadata: { changedFields },
    });
  }

  return serializeVendor(vendor, { includeSensitive: true });
}

export async function deleteVendor(userId, vendorId) {
  const vendor = await findOwnedVendorOrFail(vendorId, userId);

  const docs = await Document.find({ userId, vendorId: vendor._id });
  for (const doc of docs) {
    await deleteStoredFile(doc);
  }

  await Promise.all([
    Document.deleteMany({ userId, vendorId: vendor._id }),
    WorkflowRun.deleteMany({ userId, vendorId: vendor._id }),
    AuditLog.deleteMany({ userId, vendorId: vendor._id }),
    Vendor.deleteOne({ _id: vendor._id, userId }),
  ]);

  return { deleted: true, id: vendorId };
}
