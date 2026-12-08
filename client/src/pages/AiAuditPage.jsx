import { useCallback, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { analyticsApi } from '../api/endpoints.js';
import { formatDateTime } from '../utils/constants.js';
import { EmptyState, ErrorState, LoadingState } from '../components/UiStates.jsx';

export function AiAuditPage() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAudit = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await analyticsApi.aiFeedback();
      setLogs(data.logs || []);
      setSummary(data.summary || null);
    } catch (err) {
      setError(err.message || 'Failed to load AI feedback audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          AI Accuracy &amp; Human Override Audit
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Every administrative override of AI triage suggestions is recorded here to evaluate model alignment.
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Completed AI Analyses
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalAnalyzed}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              AI Acceptance Rate
            </p>
            <p className="text-2xl font-bold font-mono text-violet-700 mt-1">
              {summary.acceptanceRate}%
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Logged Human Overrides
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{summary.overrideCount}</p>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading AI override audit trail..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAudit} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No AI overrides recorded yet"
          description="When administrators override an AI category, priority, or department suggestion during triage, the delta and rationale appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Ticket
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    AI Suggestion
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Human Decision
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Override Rationale
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Admin &amp; Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                      {log.complaintId?.trackingCode || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-violet-800 font-medium">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        {log.aiSuggestedDepartment || '—'}
                      </span>
                      <p className="text-slate-500 mt-0.5">
                        {log.aiSuggestedCategory} · {log.aiSuggestedPriority}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-blue-900">
                        {log.humanSelectedDepartment}
                      </span>
                      <p className="text-slate-600 mt-0.5">
                        {log.humanSelectedCategory} · {log.humanSelectedPriority}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-xs">{log.reason}</td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      <p className="font-medium text-slate-800">
                        {log.overriddenBy?.fullName || 'Admin'}
                      </p>
                      <p>{formatDateTime(log.createdAt)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
