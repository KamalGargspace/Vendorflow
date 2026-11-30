import { CheckCircle2, Clock, AlertTriangle, XCircle, MinusCircle, Loader2 } from 'lucide-react';
import { formatDateTime } from '../../lib/utils.js';
import { StatusBadge } from './StatusBadge.jsx';

function getStageIcon(status) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
    case 'running':
      return <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />;
    case 'failed':
      return <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />;
    case 'unavailable':
      return <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
    case 'skipped':
      return <MinusCircle className="h-5 w-5 text-slate-400 dark:text-slate-500" />;
    default:
      return <Clock className="h-5 w-5 text-slate-400 dark:text-slate-500" />;
  }
}

function formatDurationMs(startedAt, completedAt) {
  if (!startedAt || !completedAt) return null;
  const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime();
  if (Number.isNaN(ms) || ms < 0) return null;
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function WorkflowTimeline({ stages = [] }) {
  return (
    <ol className="space-y-4">
      {stages.map((stage, index) => {
        const duration = formatDurationMs(stage.startedAt, stage.completedAt);
        const isLast = index === stages.length - 1;
        return (
          <li key={`${stage.stageName}-${index}`} className="relative flex gap-4">
            {!isLast ? (
              <span
                className="absolute left-[11px] top-7 h-[calc(100%-8px)] w-px bg-slate-200 dark:bg-slate-800"
                aria-hidden="true"
              />
            ) : null}
            <div className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900">
              {getStageIcon(stage.status)}
            </div>
            <div className="flex-1 rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    Stage {index + 1}
                  </span>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {stage.stageName}
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  {duration ? (
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {duration}
                    </span>
                  ) : null}
                  <StatusBadge value={stage.status} />
                </div>
              </div>
              {stage.resultSummary ? (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {stage.resultSummary}
                </p>
              ) : null}
              {stage.details?.errorMessage ? (
                <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {stage.details.errorMessage}
                </p>
              ) : null}
              {stage.completedAt ? (
                <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                  Completed {formatDateTime(stage.completedAt)}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
