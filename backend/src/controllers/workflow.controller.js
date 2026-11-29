import * as workflowService from '../services/workflow.service.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const processVendorOnboarding = asyncHandler(async (req, res) => {
  const result = await workflowService.executeVendorOnboardingWorkflow({
    userId: req.user._id,
    vendorId: req.params.id,
  });

  return sendSuccess(res, result, 200, 'Vendor onboarding workflow completed');
});

export const listWorkflowRuns = asyncHandler(async (req, res) => {
  const vendorId = typeof req.query.vendorId === 'string' ? req.query.vendorId : undefined;
  const runs = await workflowService.listWorkflowRuns(req.user._id, { vendorId });
  return sendSuccess(res, { workflowRuns: runs });
});

export const getWorkflowRun = asyncHandler(async (req, res) => {
  const workflowRun = await workflowService.getWorkflowRunById(req.user._id, req.params.id);
  return sendSuccess(res, { workflowRun });
});
