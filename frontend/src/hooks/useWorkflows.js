import { useQuery } from '@tanstack/react-query';
import { fetchWorkflowRunById, fetchWorkflowRuns } from '../api/workflows.api.js';

export function useWorkflowRuns(vendorId) {
  return useQuery({
    queryKey: ['workflow-runs', vendorId || 'all'],
    queryFn: () => fetchWorkflowRuns(vendorId),
  });
}

export function useWorkflowRun(id) {
  return useQuery({
    queryKey: ['workflow-run', id],
    queryFn: () => fetchWorkflowRunById(id),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === 'running' ? 1500 : false),
  });
}
