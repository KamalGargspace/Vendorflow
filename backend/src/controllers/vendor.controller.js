import * as vendorService from '../services/vendor.service.js';
import { listVendorAuditLogs } from '../services/audit.service.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const createVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.createVendor(req.user._id, req.body);
  return sendSuccess(res, { vendor }, 201, 'Vendor created successfully');
});

export const listVendors = asyncHandler(async (req, res) => {
  const result = await vendorService.listVendors(req.user._id, req.query);
  return sendSuccess(res, { vendors: result.items }, 200, undefined, {
    pagination: result.pagination,
  });
});

export const getVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getVendorById(req.user._id, req.params.id);
  return sendSuccess(res, { vendor });
});

export const updateVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.updateVendor(req.user._id, req.params.id, req.body);
  return sendSuccess(res, { vendor }, 200, 'Vendor updated successfully');
});

export const deleteVendor = asyncHandler(async (req, res) => {
  const result = await vendorService.deleteVendor(req.user._id, req.params.id);
  return sendSuccess(res, result, 200, 'Vendor deleted successfully');
});

export const getVendorAuditLogs = asyncHandler(async (req, res) => {
  const logs = await listVendorAuditLogs(req.user._id, req.params.id);
  return sendSuccess(res, { auditLogs: logs });
});
