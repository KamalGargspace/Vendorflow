import { apiRequest, getApiUrl } from './client.js';

export async function fetchVendorDocuments(vendorId) {
  const res = await apiRequest(`/vendors/${vendorId}/documents`);
  return res.data.documents;
}

export async function uploadVendorDocument({ vendorId, file, documentType }) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('documentType', documentType);

  const res = await apiRequest(`/vendors/${vendorId}/documents`, {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  return res.data.document;
}

export async function fetchDocumentAccess(documentId) {
  const res = await apiRequest(`/documents/${documentId}`);
  const accessUrl = res.data.accessUrl;
  return {
    ...res.data,
    resolvedUrl: accessUrl.startsWith('http')
      ? accessUrl
      : getApiUrl(accessUrl.replace(/^\/api/, '')),
  };
}

export async function deleteVendorDocument(documentId) {
  const res = await apiRequest(`/documents/${documentId}`, {
    method: 'DELETE',
  });
  return res.data;
}
