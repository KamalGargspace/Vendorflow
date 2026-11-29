import * as dashboardService from '../services/dashboard.service.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getDashboardStats(req.user._id);
  return sendSuccess(res, stats);
});

export const getActivity = asyncHandler(async (req, res) => {
  const activity = await dashboardService.getDashboardActivity(req.user._id);
  return sendSuccess(res, { activity });
});
