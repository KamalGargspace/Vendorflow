import { Document } from '../models/Document.js';
import { findOwnedDocumentOrFail, findOwnedVendorOrFail } from '../middleware/ownership.middleware.js';
import { hasValidMagicBytes } from '../middleware/upload.middleware.js';
import { AppError } from '../utils/apiResponse.js';
import { recordAuditLog } from './audit.service.js';
import { deleteStoredFile, getAuthorizedFileAccess, storePrivateFile } from './storage.service.js';

export function serializeDocument(doc) {
  const d = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: d._id.toString(),
    userId: d.userId.toString(),
    vendorId: d.vendorId.toString(),
    originalName: d.originalName,
    mimeType: d.mimeType,
    fileSize: d.fileSize,
    storageProvider: d.storageProvider,
    documentType: d.documentType,
    uploadedAt: d.uploadedAt,
  };
}

export async function uploadVendorDocument({ userId, vendorId, file, documentType }) {
  const vendor = await findOwnedVendorOrFail(vendorId, userId);

  if (!file) {
    throw new AppError('Document file is required', 400, 'FILE_REQUIRED');
  }

  if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
    throw new AppError(
      'Uploaded file signature does not match its declared PDF, PNG, or JPEG type',
      400,
      'INVALID_FILE_SIGNATURE',
    );
  }

  const stored = await storePrivateFile({ userId, vendorId: vendor._id, file });

  const document = await Document.create({
    userId,
    vendorId: vendor._id,
    originalName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    storageProvider: stored.storageProvider,
    storageKey: stored.storageKey,
    cloudinaryResourceType: stored.cloudinaryResourceType,
    documentType,
    uploadedAt: new Date(),
  });

  await recordAuditLog({
    userId,
    vendorId: vendor._id,
    action: 'DOCUMENT_UPLOADED',
    description: `Uploaded ${documentType} document (${file.originalname})`,
    metadata: {
      documentId: document._id.toString(),
      documentType,
      mimeType: file.mimetype,
      fileSize: file.size,
      storageProvider: stored.storageProvider,
    },
  });

  return serializeDocument(document);
}

export async function listVendorDocuments(userId, vendorId) {
  await findOwnedVendorOrFail(vendorId, userId);
  const docs = await Document.find({ userId, vendorId }).sort({ uploadedAt: -1 }).lean();
  return docs.map(serializeDocument);
}

export async function getOwnedDocumentAccess(userId, documentId) {
  const doc = await findOwnedDocumentOrFail(documentId, userId);
  const access = await getAuthorizedFileAccess(doc);
  return {
    document: serializeDocument(doc),
    access,
  };
}

export async function deleteOwnedDocument(userId, documentId) {
  const doc = await findOwnedDocumentOrFail(documentId, userId);
  await deleteStoredFile(doc);
  await Document.deleteOne({ _id: doc._id, userId });

  await recordAuditLog({
    userId,
    vendorId: doc.vendorId,
    action: 'DOCUMENT_DELETED',
    description: `Deleted ${doc.documentType} document (${doc.originalName})`,
    metadata: {
      documentId: doc._id.toString(),
      documentType: doc.documentType,
    },
  });

  return { deleted: true, id: documentId };
}
