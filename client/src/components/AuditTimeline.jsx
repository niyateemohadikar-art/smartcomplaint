import { Check } from 'lucide-react';
import { formatDateTime } from '../utils/constants.js';

export function AuditTimeline({ auditLogs = [], resolutionSummary = null }) {
  if (!auditLogs.length) {
    return <p className="text-xs text-slate-500">No lifecycle audit entries recorded yet.</p>;
  }

  return (
    <div className="space-y-4">
      {resolutionSummary && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          <p className="text-xs font-semibold text-emerald-900 uppercase tracking-wider">
            Resolution Summary
          </p>
          <p className="text-sm text-emerald-950 mt-1 leading-relaxed">{resolutionSummary}</p>
        </div>
      )}

      <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
        {auditLogs.map((entry, idx) => {
          const isLast = idx === auditLogs.length - 1;
          const actorName =
            entry.performedBy?.fullName ||
            (entry.actorRole === 'SYSTEM_AI' ? 'ResolveAI Advisory Engine' : entry.actorRole);

          return (
            <li key={entry._id || `${entry.action}-${idx}`} className="pl-6 relative">
              <span
                className={`absolute -left-[11px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full ${
                  isLast
                    ? 'bg-blue-600 ring-4 ring-blue-100 text-white'
                    : 'bg-blue-600 text-white'
                }`}
                aria-hidden="true"
              >
                <Check className="w-3 h-3" />
              </span>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {entry.toStatus}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {entry.action}
                  </span>
                  {entry.isInternal && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-600">
                      Internal
                    </span>
                  )}
                </div>
                <time className="text-[11px] text-slate-500">
                  {formatDateTime(entry.timestamp)}
                </time>
              </div>

              <p className="text-xs text-slate-600 mt-0.5">
                By <span className="font-medium text-slate-800">{actorName}</span> ({entry.actorRole})
              </p>

              {entry.note && (
                <p className="text-xs text-slate-700 mt-1.5 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 leading-relaxed">
                  {entry.note}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
