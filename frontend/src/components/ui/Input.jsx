import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

export const Input = forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-sm transition-colors file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-slate-700 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100 dark:file:bg-slate-800 dark:file:text-slate-200 dark:placeholder:text-slate-500 dark:focus-visible:ring-blue-400',
      className,
    )}
    {...props}
  />
));

Input.displayName = 'Input';
