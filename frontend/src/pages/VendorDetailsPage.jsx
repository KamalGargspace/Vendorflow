import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Trash2,
  Upload,
  CheckCircle2,
  XCircle,
  Sparkles,
  Mail,
  Copy,
  Check,
  GitBranch,
  History,
  AlertTriangle,
} from 'lucide-react';
import {
  useDeleteDocument,
  useDeleteVendor,
  useProcessVendorOnboarding,
  useUploadDocument,
  useVendor,
  useVendorAuditLogs,
  useVendorDocuments,
} from '../hooks/useVendors.js';
import { useWorkflowRuns } from '../hooks/useWorkflows.js';
import { DOCUMENT_TYPE_LABELS, formatDateTime } from '../lib/utils.js';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Label } from '../components/ui/Label.jsx';
import { Select } from '../components/ui/Select.jsx';
import { StatusBadge } from '../components/shared/StatusBadge.jsx';
import { LoadingState } from '../components/shared/LoadingState.jsx';
import { ErrorState } from '../components/shared/ErrorState.jsx';
import { ConfirmDialog } from '../components/shared/ConfirmDialog.jsx';
import { DocumentList } from '../components/shared/DocumentList.jsx';

function ValidationCheckRow({ label, passed, detail }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="flex items-start gap-2.5">
        {passed ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        )}
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
          passed
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
            : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
        }`}
      >
        {passed ? 'Passed' : 'Attention'}
      </span>
    </div>
  );
}

export function VendorDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const vendorQuery = useVendor(id);
  const docsQuery = useVendorDocuments(id);
  const auditQuery = useVendorAuditLogs(id);
  const runsQuery = useWorkflowRuns(id);

  const uploadMutation = useUploadDocument(id);
  const deleteDocMutation = useDeleteDocument(id);
  const deleteVendorMutation = useDeleteVendor();
  const processMutation = useProcessVendorOnboarding(id);

  const [docType, setDocType] = useState('tax_certificate');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [copiedFollowUp, setCopiedFollowUp] = useState(false);

  if (vendorQuery.isLoading) {
    return <LoadingState message="Loading vendor profile..." />;
  }

  if (vendorQuery.isError) {
    return (
      <ErrorState
        title="Unable to load vendor"
        message={vendorQuery.error?.message}
        onRetry={() => vendorQuery.refetch()}
      />
    );
  }

  const vendor = vendorQuery.data;
  const documents = docsQuery.data || [];
  const auditLogs = auditQuery.data || [];
  const workflowRuns = runsQuery.data || [];
  const validation = vendor.validationResults;
  const ai = vendor.aiAnalysis;

  async function handleUpload(e) {
    e.preventDefault();
    setUploadError('');
    if (!selectedFile) {
      setUploadError('Please select a PDF, PNG, or JPEG file first.');
      return;
    }
    try {
      await uploadMutation.mutateAsync({ file: selectedFile, documentType: docType });
      setSelectedFile(null);
      const input = document.getElementById('vendor-detail-file-input');
      if (input) input.value = '';
    } catch (err) {
      setUploadError(err.message || 'Document upload failed');
    }
  }

  async function handleRunWorkflow() {
    const result = await processMutation.mutateAsync();
    if (result?.workflowRun?.id) {
      navigate(`/workflow-runs/${result.workflowRun.id}`);
    }
  }

  async function handleDeleteVendor() {
    await deleteVendorMutation.mutateAsync(vendor.id);
    setDeleteOpen(false);
    navigate('/vendors');
  }

  function copyFollowUp() {
    if (!vendor.followUpMessage) return;
    navigator.clipboard.writeText(vendor.followUpMessage);
    setCopiedFollowUp(true);
    setTimeout(() => setCopiedFollowUp(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <Link
            to="/vendors"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Vendors
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {vendor.companyName}
            </h1>
            <StatusBadge value={vendor.status} />
            <StatusBadge value={vendor.riskLevel} />
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Country: {vendor.country} • Submitted {formatDateTime(vendor.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handleRunWorkflow} disabled={processMutation.isPending}>
            <Play className="h-4 w-4" />
            {processMutation.isPending ? 'Running Workflow...' : 'Run Onboarding Workflow'}
          </Button>
          <Button
            variant="outline"
            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/15 dark:hover:text-red-300"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>

      {processMutation.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          Workflow execution error: {processMutation.error?.message}
        </div>
      ) : null}

      {/* Final Decision Banner */}
      {vendor.decisionExplanation ? (
        <Card
          className={
            vendor.status === 'approved'
              ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              : vendor.status === 'rejected'
                ? 'border-red-200 bg-red-50/40 dark:border-red-500/30 dark:bg-red-500/10'
                : 'border-amber-200 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-500/10'
          }
        >
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Final Onboarding Decision</span>
              {vendor.lastWorkflowRunId ? (
                <Link
                  to={`/workflow-runs/${vendor.lastWorkflowRunId}`}
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Inspect Latest Workflow Run
                </Link>
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {vendor.decisionExplanation}
            </p>
            {vendor.rejectionReason ? (
              <p className="rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-slate-950/70 dark:text-red-300">
                Rejection Reason: {vendor.rejectionReason}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Vendor Profile */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Vendor Profile</CardTitle>
            <CardDescription>Submitted legal, contact, and banking details</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Registration Number</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {vendor.registrationNumber || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Tax ID</dt>
                <dd className="mt-0.5 font-mono text-slate-900 dark:text-slate-100">
                  {vendor.taxIdMasked || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Primary Contact</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {vendor.contactName || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Contact Email</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {vendor.contactEmail || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Bank Account Holder</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {vendor.bankAccountName || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Bank & Account</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {vendor.bankName || '—'}{' '}
                  {vendor.bankAccountNumberMasked ? `(${vendor.bankAccountNumberMasked})` : ''}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Validation Breakdown */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Deterministic Validation Results</CardTitle>
            <CardDescription>Rule-based compliance checks executed on backend</CardDescription>
          </CardHeader>
          <CardContent>
            {!validation ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Validation has not been executed yet. Click <strong>Run Onboarding Workflow</strong>{' '}
                to evaluate all rules.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                <ValidationCheckRow
                  label="Required Information"
                  passed={validation.requiredFields?.passed}
                  detail={validation.requiredFields?.summary}
                />
                <ValidationCheckRow
                  label="Country Tax ID Format"
                  passed={validation.taxId?.passed}
                  detail={validation.taxId?.message}
                />
                <ValidationCheckRow
                  label="Required Supporting Documents"
                  passed={validation.documents?.passed}
                  detail={validation.documents?.summary}
                />
                <ValidationCheckRow
                  label="Company & Bank Account Name Match"
                  passed={validation.bankNameMatch?.passed}
                  detail={validation.bankNameMatch?.message}
                />
                <ValidationCheckRow
                  label="Duplicate Submission Check"
                  passed={!validation.duplicateCheck?.isDuplicate}
                  detail={validation.duplicateCheck?.summary}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Gemini AI Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Gemini AI Compliance Review
          </CardTitle>
          <CardDescription>
            Structured AI risk review (advisory only — deterministic rules govern final status)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!ai ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              AI review has not run yet. Run the onboarding workflow to generate a structured
              Gemini analysis.
            </p>
          ) : !ai.available ? (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">AI Analysis Unavailable ({ai.status})</p>
                <p className="mt-0.5 text-xs">{ai.errorMessage}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Model: <strong className="text-slate-800 dark:text-slate-200">{ai.model}</strong>
                </span>
                <span>
                  Recommended Action:{' '}
                  <strong className="uppercase text-slate-800 dark:text-slate-200">
                    {ai.recommendedAction?.replace(/_/g, ' ')}
                  </strong>
                </span>
                <StatusBadge value={ai.riskLevel} />
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {ai.explanation}
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Key Findings
                  </h4>
                  {ai.findings?.length ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700 dark:text-slate-300">
                      {ai.findings.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      No inconsistencies flagged.
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Missing Information
                  </h4>
                  {ai.missingInformation?.length ? (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-700 dark:text-slate-300">
                      {ai.missingInformation.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      No missing information identified.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Vendor Follow-up Message */}
      {vendor.followUpMessage ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Vendor Follow-Up Draft
              </CardTitle>
              <CardDescription>Ready-to-send outreach for missing or flagged items</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={copyFollowUp}>
              {copiedFollowUp ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedFollowUp ? 'Copied' : 'Copy Message'}
            </Button>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
              {vendor.followUpMessage}
            </pre>
          </CardContent>
        </Card>
      ) : null}

      {/* Supporting Documents */}
      <Card>
        <CardHeader>
          <CardTitle>Supporting Documents</CardTitle>
          <CardDescription>Upload and manage private PDF, PNG, or JPEG documents</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form
            onSubmit={handleUpload}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-slate-950/60"
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="detail-doc-type">Document Type</Label>
              <Select
                id="detail-doc-type"
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
              >
                {Object.entries(DOCUMENT_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="vendor-detail-file-input">File (PDF, PNG, JPEG)</Label>
              <Input
                id="vendor-detail-file-input"
                type="file"
                accept="application/pdf,image/png,image/jpeg"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </div>
            <Button type="submit" disabled={uploadMutation.isPending}>
              <Upload className="h-4 w-4" />
              {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
            </Button>
          </form>

          {uploadError ? (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{uploadError}</p>
          ) : null}

          <DocumentList
            documents={documents}
            isDeleting={deleteDocMutation.isPending}
            onDelete={(docId) => deleteDocMutation.mutateAsync(docId)}
          />
        </CardContent>
      </Card>

      {/* Workflow History & Audit Trail */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Workflow History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {workflowRuns.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No workflow runs recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {workflowRuns.map((run) => (
                  <Link
                    key={run.id}
                    to={`/workflow-runs/${run.id}`}
                    className="-mx-2 flex items-center justify-between rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <p className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
                        Run #{run.id.slice(-6)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(run.startedAt)}
                      </p>
                    </div>
                    <StatusBadge value={run.outputSummary?.status || run.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Audit Trail
            </CardTitle>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No audit entries recorded yet.
              </p>
            ) : (
              <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log._id}
                    className="border-l-2 border-slate-200 pl-3 text-sm dark:border-slate-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {log.action}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        {formatDateTime(log.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {log.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete vendor record?"
        description={`This will permanently delete "${vendor.companyName}", all uploaded documents, workflow runs, and audit logs.`}
        confirmLabel="Delete Vendor"
        destructive
        isPending={deleteVendorMutation.isPending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDeleteVendor}
      />
    </div>
  );
}
