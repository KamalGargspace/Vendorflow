import { cn } from '../../lib/utils.js';

export function StatCard({ title, value, subtitle, icon, tone = 'blue' }) {
  const CardIcon = icon;
  const toneClasses = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
          {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {CardIcon ? (
          <div className={cn('rounded-lg p-2.5', toneClasses[tone] || toneClasses.blue)}>
            <CardIcon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
