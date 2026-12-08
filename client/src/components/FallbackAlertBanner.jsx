import { AlertTriangle, RefreshCw } from 'lucide-react';

export function FallbackAlertBanner({ failureReason, onRetry, retrying = false, isAdmin = false }) {
  return (
    <div
      role="status"
      className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-amber-950">
            Automated AI triage was unavailable at submission. Please review and assign manually.
          </p>
          {failureReason && (
            <p className="text-xs font-mono text-amber-800 mt-0.5">Reason: {failureReason}</p>
          )}
        </div>
      </div>

      {isAdmin && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-semibold shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} aria-hidden="true" />
          {retrying ? 'Retrying...' : 'Retry AI Analysis'}
        </button>
      )}
    </div>
  );
}
