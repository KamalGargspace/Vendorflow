import { useState } from 'react';
import { FileText, ExternalLink, Trash2, ShieldCheck } from 'lucide-react';
import { fetchDocumentAccess } from '../../api/documents.api.js';
import { DOCUMENT_TYPE_LABELS, formatDateTime, formatFileSize } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { EmptyState } from './EmptyState.jsx';

export function DocumentList({ documents = [], onDelete, isDeleting = false }) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [openingId, setOpeningId] = useState(null);
  const [accessError, setAccessError] = useState('');

  async function handleViewDocument(doc) {
    setAccessError('');
    setOpeningId(doc.id);
    try {
      const { resolvedUrl } = await fetchDocumentAccess(doc.id);
      window.open(resolvedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setAccessError(err.message || 'Failed to generate authorized document link');
    } finally {
      setOpeningId(null);
    }
  }

  if (documents.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No documents uploaded"
        description="Upload supporting PDF, PNG, or JPEG compliance files to complete verification."
      />
    );
  }

  return (
    <div className="space-y-3">
      {accessError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {accessError}
        </div>
      ) : null}

      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/60">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center dark:hover:bg-slate-900/70"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {doc.originalName}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>{DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}</span>
                  <span>{formatFileSize(doc.fileSize)}</span>
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    Private ({doc.storageProvider})
                  </span>
                  <span>Uploaded {formatDateTime(doc.uploadedAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={openingId === doc.id}
                onClick={() => handleViewDocument(doc)}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {openingId === doc.id ? 'Authorizing...' : 'View'}
              </Button>
              {onDelete ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                  onClick={() => setDeleteTarget(doc)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete supporting document?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.originalName}" from private storage.`
            : ''
        }
        confirmLabel="Delete Document"
        destructive
        isPending={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget || !onDelete) return;
          await onDelete(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
