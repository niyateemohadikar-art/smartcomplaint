import { useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Sparkles, TrendingUp } from 'lucide-react';
import { analyticsApi } from '../api/endpoints.js';
import { ErrorState, LoadingState } from '../components/UiStates.jsx';

function BarRow({ label, count, maxCount, accentClass = 'bg-blue-600' }) {
  const pct = maxCount > 0 ? Math.max(4, Math.round((count / maxCount) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-slate-800 truncate pr-2">{label}</span>
        <span className="font-mono font-semibold text-slate-700 shrink-0">{count}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full ${accentClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await analyticsApi.overview();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Failed to load campus analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <LoadingState label="Aggregating campus operational metrics..." />;
  if (error) return <ErrorState message={error} onRetry={loadAnalytics} />;
  if (!overview) return null;

  const { kpis, byStatus, byCategory, byZone, byDepartment, aiMetrics } = overview;

  const maxCategory = Math.max(...(byCategory || []).map((x) => x.count), 1);
  const maxZone = Math.max(...(byZone || []).map((x) => x.count), 1);
  const maxDept = Math.max(...(byDepartment || []).map((x) => x.total), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Campus Operational Analytics
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Live MongoDB aggregation across ticket volumes, zone hotspots, SLA turnaround, and AI triage accuracy.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Complaints</span>
            <BarChart3 className="w-4 h-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{kpis.totalComplaints}</p>
          <p className="text-xs text-slate-500 mt-1">{kpis.openComplaints} currently active</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Resolution Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold font-mono text-emerald-700 mt-2">
            {kpis.resolutionRate}%
          </p>
          <p className="text-xs text-slate-500 mt-1">{kpis.resolvedOrClosed} resolved/closed</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Turnaround</span>
            <Clock className="w-4 h-4 text-blue-900" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold font-mono text-slate-900 mt-2">
            {kpis.avgResolutionHours !== null ? `${kpis.avgResolutionHours}h` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Submission to resolution</p>
        </div>

        <div className="bg-violet-50/70 border border-violet-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-violet-800">
            <span className="text-xs font-semibold uppercase tracking-wider">AI Acceptance</span>
            <Sparkles className="w-4 h-4 text-violet-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold font-mono text-violet-900 mt-2">
            {aiMetrics.acceptanceRate}%
          </p>
          <p className="text-xs text-violet-700 mt-1">
            {aiMetrics.overrideCount} overrides / {aiMetrics.triagedWithAi} AI-analyzed
          </p>
        </div>
      </div>

      {/* Status Distribution Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-blue-600" aria-hidden="true" />
          Lifecycle Status Breakdown
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {(byStatus || []).map((item) => (
            <div
              key={item.status}
              className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center"
            >
              <span className="block text-[10px] font-semibold text-slate-500 uppercase">
                {item.status}
              </span>
              <span className="block text-xl font-bold font-mono text-slate-900 mt-1">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Breakdown Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Category Distribution</h2>
          {byCategory?.length ? (
            <div className="space-y-3">
              {byCategory.map((row) => (
                <BarRow
                  key={row.category || 'unassigned'}
                  label={row.category || 'Awaiting Classification'}
                  count={row.count}
                  maxCount={maxCategory}
                  accentClass="bg-blue-600"
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No category data yet.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Campus Zone Hotspots</h2>
          {byZone?.length ? (
            <div className="space-y-3">
              {byZone.map((row) => (
                <BarRow
                  key={row.campusZone}
                  label={row.campusZone}
                  count={row.count}
                  maxCount={maxZone}
                  accentClass="bg-blue-900"
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No zone data yet.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Department Workload</h2>
          {byDepartment?.length ? (
            <div className="space-y-3">
              {byDepartment.map((row) => (
                <BarRow
                  key={row.departmentCode}
                  label={`${row.departmentName} (${row.open} open)`}
                  count={row.total}
                  maxCount={maxDept}
                  accentClass="bg-violet-600"
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No department assignments yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
