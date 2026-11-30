import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, AlertCircle, Building2 } from 'lucide-react';
import { useWorkflowRun } from '../hooks/useWorkflows.js';
import { formatDateTime } from '../lib/utils.js';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { ErrorState } from '../components/shared/ErrorState.jsx';
import { WorkflowTimeline } from '../components/shared/WorkflowTimeline.jsx';

export function WorkflowRunDetailsPage() {
  const { id } = useParams();
  const { data: run, isLoading, isError, error, refetch, isFetching } = useWorkflowRun(id);

  if (isLoading) {
    return <LoadingState message="Loading workflow execution timeline..." />;
  }

  if (isError) {
    return (
      <ErrorState
        title="Unable to load workflow run"
        message={error?.message}
        onRetry={refetch}
      />
    );
  }

  const outputStatus = run.outputSummary?.status;
  const outputRisk = run.outputSummary?.riskLevel;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/workflow-runs"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Workflow Runs
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Workflow Run #{run.id.slice(-8)}
            </h1>
            <StatusBadge value={run.status} />
            {outputStatus ? <StatusBadge value={outputStatus} /> : null}
            {outputRisk ? <StatusBadge value={outputRisk} /> : null}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Started {formatDateTime(run.startedAt)}
            {run.completedAt ? ` • Completed ${formatDateTime(run.completedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {run.vendorId ? (
            <Link to={`/vendors/${run.vendorId}`}>
              <Button size="sm">
                <Building2 className="h-3.5 w-3.5" />
                View Vendor Details
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {run.errorMessage ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Workflow Execution Error</p>
            <p className="mt-0.5">{run.errorMessage}</p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Vendor
            </p>
            <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
              {run.vendor?.companyName || run.inputSummary?.companyName || 'Vendor'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Country: {run.vendor?.country || run.inputSummary?.country || '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Current / Last Stage
            </p>
            <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
              {run.currentStage || '—'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {run.stages?.length || 0} stages total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Input Summary
            </p>
            <p className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
              {run.inputSummary?.documentCount ?? 0} uploaded document(s)
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {run.inputSummary?.requiredDocumentsCount ?? 0} required by policy
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Execution Stage Timeline</CardTitle>
          <CardDescription>
            Persisted backend stage-by-stage verification and AI review logs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <WorkflowTimeline stages={run.stages || []} />
        </CardContent>
      </Card>
    </div>
  );
}
