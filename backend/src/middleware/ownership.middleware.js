import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { Document } from '../models/Document.js';
import { WorkflowRun } from '../models/WorkflowRun.js';
import { AppError, asyncHandler } from '../utils/apiResponse.js';

/**
 * Validate MongoDB ObjectId syntax.
 */
export function assertValidObjectId(id, resourceLabel = 'resource') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${resourceLabel} identifier`, 400, 'INVALID_ID');
  }
}

/**
 * Retrieve a vendor strictly scoped to the authenticated user.
 */
export async function findOwnedVendorOrFail(vendorId, userId) {
  assertValidObjectId(vendorId, 'vendor');
  const vendor = await Vendor.findOne({ _id: vendorId, userId });
  if (!vendor) {
    throw new AppError('Vendor not found', 404, 'VENDOR_NOT_FOUND');
  }
  return vendor;
}

/**
 * Retrieve a document strictly scoped to the authenticated user.
 */
export async function findOwnedDocumentOrFail(documentId, userId) {
  assertValidObjectId(documentId, 'document');
  const doc = await Document.findOne({ _id: documentId, userId });
  if (!doc) {
    throw new AppError('Document not found', 404, 'DOCUMENT_NOT_FOUND');
  }
  return doc;
}

/**
 * Retrieve a workflow run strictly scoped to the authenticated user.
 */
export async function findOwnedWorkflowRunOrFail(runId, userId) {
  assertValidObjectId(runId, 'workflow run');
  const run = await WorkflowRun.findOne({ _id: runId, userId });
  if (!run) {
    throw new AppError('Workflow run not found', 404, 'WORKFLOW_RUN_NOT_FOUND');
  }
  return run;
}

/**
 * Middleware that ensures `:id` belongs to `req.user._id`.
 */
export const requireOwnedVendor = asyncHandler(async (req, _res, next) => {
  req.vendor = await findOwnedVendorOrFail(req.params.id, req.user._id);
  next();
});
