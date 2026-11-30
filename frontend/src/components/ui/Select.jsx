import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

export const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-100 dark:focus-visible:ring-blue-400',
      className,
    )}
    {...props}
  >
    {children}
  </select>
));

Select.displayName = 'Select';
