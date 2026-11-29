import { apiRequest } from './client.js';

export async function fetchWorkflowRuns(vendorId) {
  const query = vendorId ? `?vendorId=${encodeURIComponent(vendorId)}` : '';
  const res = await apiRequest(`/workflow-runs${query}`);
  return res.data.workflowRuns;
}

export async function fetchWorkflowRunById(id) {
  const res = await apiRequest(`/workflow-runs/${id}`);
  return res.data.workflowRun;
}
