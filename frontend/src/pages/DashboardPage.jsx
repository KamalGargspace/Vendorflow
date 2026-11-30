import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  PlusCircle,
  ArrowRight,
  GitBranch,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useDashboardActivity, useDashboardStats } from '../hooks/useDashboard.js';
import { useTheme } from '../hooks/useTheme.js';
import { formatDateTime } from '../lib/utils.js';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { StatCard } from '../components/shared/StatCard.jsx';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { ErrorState } from '../components/shared/ErrorState.jsx';
import { EmptyState } from '../components/shared/EmptyState.jsx';

const BAR_COLORS = {
  approved: '#10b981',
  pending: '#f59e0b',
  rejected: '#ef4444',
};

export function DashboardPage() {
  const statsQuery = useDashboardStats();
  const activityQuery = useDashboardActivity();
  const { isDark } = useTheme();

  if (statsQuery.isLoading) {
    return <LoadingState message="Loading procurement dashboard..." />;
  }

  if (statsQuery.isError) {
    return (
      <ErrorState
        message={statsQuery.error?.message}
        onRetry={() => statsQuery.refetch()}
      />
    );
  }

  const stats = statsQuery.data;
  const counts = stats?.counts || { total: 0, approved: 0, pending: 0, rejected: 0 };
  const distribution = stats?.statusDistribution || [];
  const recentRuns = stats?.recentWorkflowRuns || [];
  const activity = activityQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Procurement Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monitor vendor onboarding pipeline, validation outcomes, and recent workflow runs.
          </p>
        </div>
        <Link to="/vendors/new">
          <Button>
            <PlusCircle className="h-4 w-4" />
            New Vendor Onboarding
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Vendors"
          value={counts.total}
          subtitle="Owned records in your workspace"
          icon={Building2}
          tone="blue"
        />
        <StatCard
          title="Approved"
          value={counts.approved}
          subtitle="Passed all compliance checks"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending Review"
          value={counts.pending}
          subtitle="Missing docs, mismatch, or duplicate"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Rejected"
          value={counts.rejected}
          subtitle="Critical compliance failures"
          icon={XCircle}
          tone="red"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Status Distribution</CardTitle>
            <CardDescription>Breakdown of vendor onboarding decisions</CardDescription>
          </CardHeader>
          <CardContent>
            {counts.total === 0 ? (
              <EmptyState
                title="No vendor metrics yet"
                description="Submit your first vendor onboarding application to visualize pipeline distribution."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distribution} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#1e293b' : '#e2e8f0'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.04)' }}
                      contentStyle={{
                        borderRadius: '10px',
                        border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        color: isDark ? '#f8fafc' : '#0f172a',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                      {distribution.map((entry) => (
                        <Cell key={entry.key} fill={BAR_COLORS[entry.key] || '#2563eb'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Workflow Runs</CardTitle>
              <CardDescription>Latest onboarding pipeline executions</CardDescription>
            </div>
            <Link
              to="/workflow-runs"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentRuns.length === 0 ? (
              <EmptyState
                icon={GitBranch}
                title="No workflow runs yet"
                description="Process a vendor submission to inspect stage-by-stage verification."
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {recentRuns.map((run) => (
                  <Link
                    key={run.id}
                    to={`/workflow-runs/${run.id}`}
                    className="-mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {run.companyName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {run.country} • {formatDateTime(run.startedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge value={run.outputStatus} />
                      <ArrowRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Recent Onboarding Activity
          </CardTitle>
          <CardDescription>Audit log events across your vendors</CardDescription>
        </CardHeader>
        <CardContent>
          {activityQuery.isLoading ? (
            <LoadingState message="Loading activity log..." />
          ) : activity.length === 0 ? (
            <EmptyState
              title="No onboarding activity recorded"
              description="Vendor creation, document uploads, and workflow runs will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/vendors/${item.vendorId}`}
                        className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {item.companyName}
                      </Link>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {item.action}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                    {formatDateTime(item.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
