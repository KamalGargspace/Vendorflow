import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createVendor,
  deleteVendor,
  fetchVendorAuditLogs,
  fetchVendorById,
  fetchVendors,
  processVendorOnboarding,
  updateVendor,
} from '../api/vendors.api.js';
import {
  deleteVendorDocument,
  fetchVendorDocuments,
  uploadVendorDocument,
} from '../api/documents.api.js';

export function useVendors(params) {
  return useQuery({
    queryKey: ['vendors', params],
    queryFn: () => fetchVendors(params),
  });
}

export function useVendor(id) {
  return useQuery({
    queryKey: ['vendor', id],
    queryFn: () => fetchVendorById(id),
    enabled: Boolean(id),
  });
}

export function useVendorDocuments(vendorId) {
  return useQuery({
    queryKey: ['vendor-documents', vendorId],
    queryFn: () => fetchVendorDocuments(vendorId),
    enabled: Boolean(vendorId),
  });
}

export function useVendorAuditLogs(vendorId) {
  return useQuery({
    queryKey: ['vendor-audit-logs', vendorId],
    queryFn: () => fetchVendorAuditLogs(vendorId),
    enabled: Boolean(vendorId),
  });
}

export function useCreateVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createVendor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateVendor(vendorId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => updateVendor(vendorId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-audit-logs', vendorId] });
    },
  });
}

export function useDeleteVendor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteVendor,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['workflow-runs'] });
    },
  });
}

export function useUploadDocument(vendorId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, documentType }) =>
      uploadVendorDocument({ vendorId, file, documentType }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-documents', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['vendor-audit-logs', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteDocument(vendorId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteVendorDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-documents', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['vendor-audit-logs', vendorId] });
    },
  });
}

export function useProcessVendorOnboarding(vendorId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => processVendorOnboarding(vendorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['vendor-audit-logs', vendorId] });
      queryClient.invalidateQueries({ queryKey: ['workflow-runs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
