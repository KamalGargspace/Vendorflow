import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, PlusCircle, Building2 } from 'lucide-react';
import { useVendors } from '../hooks/useVendors.js';
import { formatDate } from '../lib/utils.js';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { ErrorState } from '../components/shared/ErrorState.jsx';
import { EmptyState } from '../components/shared/EmptyState.jsx';

export function VendorsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [riskLevel, setRiskLevel] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useVendors({
    search,
    status,
    riskLevel,
    page,
    limit: 10,
  });

  const columns = [
    {
      key: 'companyName',
      header: 'Company Name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.companyName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {row.contactEmail || 'No contact email'}
          </p>
        </div>
      ),
    },
    {
      key: 'country',
      header: 'Country',
      render: (row) => (
        <span className="inline-flex rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {row.country}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Submission Date',
      render: (row) => (
        <span className="text-slate-600 dark:text-slate-300">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge value={row.status} />,
    },
    {
      key: 'riskLevel',
      header: 'Risk Level',
      render: (row) => <StatusBadge value={row.riskLevel} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Vendors
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search, filter, and review vendor onboarding applications in your workspace.
          </p>
        </div>
        <Link to="/vendors/new">
          <Button>
            <PlusCircle className="h-4 w-4" />
            New Vendor
          </Button>
        </Link>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm sm:grid-cols-12 dark:border-slate-800/80 dark:bg-slate-900/90 dark:shadow-none">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by company, contact, or registration number..."
            className="pl-9"
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>
        <div className="sm:col-span-3">
          <Select
            value={riskLevel}
            onChange={(e) => {
              setRiskLevel(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by risk level"
          >
            <option value="all">All Risk Levels</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Loading vendors..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : (
        <DataTable
          columns={columns}
          data={data?.vendors || []}
          pagination={data?.pagination}
          onPageChange={setPage}
          onRowClick={(row) => navigate(`/vendors/${row.id}`)}
          emptyState={
            <EmptyState
              icon={Building2}
              title="No matching vendors found"
              description="Create a new vendor onboarding record or adjust your search and filter criteria."
              action={
                <Link to="/vendors/new">
                  <Button>
                    <PlusCircle className="h-4 w-4" />
                    Onboard First Vendor
                  </Button>
                </Link>
              }
            />
          }
        />
      )}
    </div>
  );
}
