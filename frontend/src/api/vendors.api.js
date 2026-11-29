import { apiRequest } from './client.js';

export async function fetchVendors(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.status && params.status !== 'all') searchParams.set('status', params.status);
  if (params.riskLevel && params.riskLevel !== 'all') searchParams.set('riskLevel', params.riskLevel);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const query = searchParams.toString();
  const res = await apiRequest(`/vendors${query ? `?${query}` : ''}`);
  return {
    vendors: res.data.vendors,
    pagination: res.meta?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  };
}

export async function fetchVendorById(id) {
  const res = await apiRequest(`/vendors/${id}`);
  return res.data.vendor;
}

export async function createVendor(payload) {
  const res = await apiRequest('/vendors', {
    method: 'POST',
    body: payload,
  });
  return res.data.vendor;
}

export async function updateVendor(id, payload) {
  const res = await apiRequest(`/vendors/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return res.data.vendor;
}

export async function deleteVendor(id) {
  const res = await apiRequest(`/vendors/${id}`, {
    method: 'DELETE',
  });
  return res.data;
}

export async function processVendorOnboarding(id) {
  const res = await apiRequest(`/vendors/${id}/process`, {
    method: 'POST',
    body: {},
  });
  return res.data;
}

export async function fetchVendorAuditLogs(id) {
  const res = await apiRequest(`/vendors/${id}/audit-logs`);
  return res.data.auditLogs;
}
