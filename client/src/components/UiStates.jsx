import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading records...' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-44 bg-slate-200 rounded" />
        <div className="h-4 w-24 bg-slate-200 rounded" />
      </div>
      <div className="space-y-3">
        <div className="h-12 bg-slate-100 rounded-lg" />
        <div className="h-12 bg-slate-100 rounded-lg" />
        <div className="h-12 bg-slate-100 rounded-lg" />
      </div>
      <p className="text-xs text-slate-500 text-center">{label}</p>
    </div>
  );
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
      <div className="mx-auto w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Unable to load data.', onRetry }) {
  return (
    <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
      <div className="mx-auto w-11 h-11 rounded-full bg-red-50 flex items-center justify-center text-red-700 mb-3">
        <AlertTriangle className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">Something went wrong</h3>
      <p className="text-sm text-slate-600 mt-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
