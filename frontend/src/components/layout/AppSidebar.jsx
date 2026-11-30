import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  GitBranch,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/vendors', label: 'Vendors', icon: Building2 },
  { to: '/vendors/new', label: 'New Vendor', icon: PlusCircle },
  { to: '/workflow-runs', label: 'Workflow Runs', icon: GitBranch },
];

export function AppSidebar({ mobileOpen, onClose }) {
  const navContent = (
    <div className="flex h-full flex-col border-r border-slate-200/90 bg-white transition-colors dark:border-slate-800/80 dark:bg-slate-900">
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              VendorFlow
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Procurement Ops</p>
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const NavIcon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/vendors'}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-blue-50 text-blue-700 shadow-sm shadow-blue-600/5 dark:bg-blue-500/15 dark:text-blue-400 dark:shadow-none'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100',
                )
              }
            >
              <NavIcon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-200/80 p-4 dark:border-slate-800/80">
        <div className="rounded-xl border border-slate-200/70 bg-gradient-to-br from-slate-50 to-blue-50/40 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:from-slate-800/60 dark:to-blue-950/30 dark:text-slate-300">
          <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            Deterministic + AI Review
          </p>
          <p className="mt-1.5 leading-relaxed text-slate-500 dark:text-slate-400">
            All decisions follow backend compliance rules with Gemini risk analysis.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm dark:bg-black/60"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      ) : null}
    </>
  );
}
