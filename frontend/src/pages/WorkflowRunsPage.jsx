import { useNavigate } from 'react-router-dom';
import { GitBranch } from 'lucide-react';
import { useWorkflowRuns } from '../hooks/useWorkflows.js';
import { formatDateTime } from '../lib/utils.js';
import { DataTable } from '../components/shared/DataTable.jsx';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { ErrorState } from '../components/shared/ErrorState.jsx';
import { EmptyState } from '../components/shared/EmptyState.jsx';

export function WorkflowRunsPage() {
  const navigate = useNavigate();
  const { data: runs = [], isLoading, isError, error, refetch } = useWorkflowRuns();

  const columns = [
    {
      key: 'id',
      header: 'Run ID',
      render: (row) => (
        <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
          #{row.id.slice(-8)}
        </span>
      ),
    },
    {
      key: 'vendor',
      header: 'Vendor',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">
            {row.vendor?.companyName || 'Vendor'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.vendor?.country || ''}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Execution',
      render: (row) => <StatusBadge value={row.status} />,
    },
    {
      key: 'decision',
      header: 'Decision',
      render: (row) => <StatusBadge value={row.outputSummary?.status || 'pending'} />,
    },
    {
      key: 'startedAt',
      header: 'Started At',
      render: (row) => (
        <span className="text-slate-600 dark:text-slate-300">{formatDateTime(row.startedAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Workflow Runs
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Inspect stage-by-stage backend execution history for every vendor onboarding run.
        </p>
      </div>

      {isLoading ? (
        <LoadingState message="Loading workflow runs..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : (
        <DataTable
          columns={columns}
          data={runs}
          onRowClick={(row) => navigate(`/workflow-runs/${row.id}`)}
          emptyState={
            <EmptyState
              icon={GitBranch}
              title="No workflow runs yet"
              description="Submit a vendor and run the onboarding workflow to inspect live stage results."
            />
          }
        />
      )}
    </div>
  );
}
