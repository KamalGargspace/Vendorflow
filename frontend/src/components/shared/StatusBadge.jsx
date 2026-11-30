import { CheckCircle2, Clock, AlertTriangle, XCircle, MinusCircle, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const STATUS_STYLES = {
  approved: {
    label: 'Approved',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    Icon: CheckCircle2,
  },
  completed: {
    label: 'Completed',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    Icon: CheckCircle2,
  },
  pending: {
    label: 'Pending',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    Icon: Clock,
  },
  running: {
    label: 'Running',
    className:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    Icon: Clock,
  },
  rejected: {
    label: 'Rejected',
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    Icon: XCircle,
  },
  failed: {
    label: 'Failed',
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    Icon: XCircle,
  },
  unavailable: {
    label: 'Unavailable',
    className:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    Icon: AlertTriangle,
  },
  skipped: {
    label: 'Skipped',
    className:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
    Icon: MinusCircle,
  },
  low: {
    label: 'Low Risk',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    Icon: CheckCircle2,
  },
  medium: {
    label: 'Medium Risk',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    Icon: AlertTriangle,
  },
  high: {
    label: 'High Risk',
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    Icon: ShieldAlert,
  },
};

export function StatusBadge({ value, labelOverride, className }) {
  const key = String(value || 'pending').toLowerCase();
  const config = STATUS_STYLES[key] || {
    label: value || 'Unknown',
    className:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    Icon: Clock,
  };
  const { Icon } = config;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.className,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{labelOverride || config.label}</span>
    </span>
  );
}
