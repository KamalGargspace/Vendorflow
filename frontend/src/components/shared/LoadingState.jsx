import { Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-slate-500 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400">
      <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
      <p className="mt-3 text-sm font-medium">{message}</p>
    </div>
  );
}
