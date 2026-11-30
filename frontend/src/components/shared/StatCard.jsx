import { cn } from '../../lib/utils.js';

export function StatCard({ title, value, subtitle, icon, tone = 'blue' }) {
  const CardIcon = icon;
  const toneClasses = {
    blue: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/20',
    emerald:
      'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/20',
    amber:
      'bg-amber-50 text-amber-600 ring-1 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/20',
    red: 'bg-red-50 text-red-600 ring-1 ring-red-100 dark:bg-red-500/15 dark:text-red-400 dark:ring-red-500/20',
  };

  return (
    <div className="group rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800/80 dark:bg-slate-900/90 dark:shadow-none dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          ) : null}
        </div>
        {CardIcon ? (
          <div className={cn('rounded-xl p-2.5 transition-transform duration-150 group-hover:scale-105', toneClasses[tone] || toneClasses.blue)}>
            <CardIcon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
