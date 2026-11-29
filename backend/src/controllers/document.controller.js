import path from 'node:path';
import {
  deleteOwnedDocument,
  getOwnedDocumentAccess,
  listVendorDocuments,
  uploadVendorDocument,
} from '../services/document.service.js';
import { uploadDocumentBodySchema } from '../validators/document.validator.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const uploadDocument = asyncHandler(async (req, res) => {
  const { documentType } = uploadDocumentBodySchema.parse(req.body);
  const document = await uploadVendorDocument({
    userId: req.user._id,
    vendorId: req.params.id,
    file: req.file,
    documentType,
  });

  return sendSuccess(res, { document }, 201, 'Document uploaded successfully');
});

export const getVendorDocuments = asyncHandler(async (req, res) => {
  const documents = await listVendorDocuments(req.user._id, req.params.id);
  return sendSuccess(res, { documents });
});

export const getDocument = asyncHandler(async (req, res) => {
  const { document, access } = await getOwnedDocumentAccess(req.user._id, req.params.id);
  const shouldDownload = req.query.download === '1' || req.query.download === 'true';

  if (shouldDownload) {
    if (access.mode === 'redirect') {
      return res.redirect(access.url);
    }
    const safeName = path.basename(document.originalName).replace(/"/g, '');
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    return res.sendFile(access.filePath);
  }

  return sendSuccess(res, {
    document,
    accessUrl:
      access.mode === 'redirect' ? access.url : `/api/documents/${document.id}?download=1`,
    expiresInSeconds: access.expiresInSeconds,
  });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const result = await deleteOwnedDocument(req.user._id, req.params.id);
  return sendSuccess(res, result, 200, 'Document deleted successfully');
});
