import { AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button.jsx';

export function ErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/60 p-8 text-center dark:border-red-500/30 dark:bg-red-500/10">
      <div className="rounded-full bg-red-100 p-2.5 text-red-600 dark:bg-red-500/20 dark:text-red-400">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      {message ? (
        <p className="mt-1 max-w-md text-sm text-red-700 dark:text-red-300">{message}</p>
      ) : null}
      {onRetry ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
