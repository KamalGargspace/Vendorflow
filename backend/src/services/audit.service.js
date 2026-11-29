import { AuditLog } from '../models/AuditLog.js';
import { findOwnedVendorOrFail } from '../middleware/ownership.middleware.js';

/**
 * Record an immutable audit trail entry scoped to userId and vendorId.
 */
export async function recordAuditLog({ userId, vendorId, action, description, metadata = {} }) {
  return AuditLog.create({
    userId,
    vendorId,
    action,
    description,
    timestamp: new Date(),
    metadata,
  });
}

/**
 * List audit logs for an owned vendor, newest first.
 */
export async function listVendorAuditLogs(userId, vendorId) {
  await findOwnedVendorOrFail(vendorId, userId);
  return AuditLog.find({ userId, vendorId }).sort({ timestamp: -1 }).limit(100).lean();
}
