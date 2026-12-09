import { useCallback, useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { analyticsApi } from '../api/endpoints.js';
import { ErrorState, LoadingState } from '../components/UiStates.jsx';

const DONUT_PALETTE = ['#2563EB', '#7C3AED', '#10B981', '#F59E0B', '#EF4444', '#14B8A6', '#64748B'];

function DonutChart({ items = [], totalLabel = '0' }) {
  const total = items.reduce((acc, item) => acc + item.count, 0);
  if (total === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-500">
        No complaint data recorded yet.
      </div>
    );
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth="18"
          />
          {items.map((item, idx) => {
            const pct = item.count / total;
            const dash = pct * circumference;
            const offset = -accumulated * circumference;
            accumulated += pct;
            return (
              <circle
                key={item.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                strokeWidth="18"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold font-mono text-slate-900">{totalLabel}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Total
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {items.map((item, idx) => {
          const pct = Math.round((item.count / total) * 100);
          return (
            <div key={item.label} className="flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: DONUT_PALETTE[idx % DONUT_PALETTE.length] }}
                />
                <span className="text-slate-700 font-medium truncate">{item.label}</span>
              </div>
              <span className="font-mono font-semibold text-slate-900 shrink-0">
                {item.count} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrendLineChart({ points = [] }) {
  if (!points.length) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-500">
        No timeline trend data yet.
      </div>
    );
  }

  const width = 360;
  const height = 140;
  const padX = 24;
  const padY = 18;
  const maxVal = Math.max(...points.map((p) => p.count), 1);

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (pt.count / maxVal) * (height - padY * 2);
    return { ...pt, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x},${height - padY} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${coords[coords.length - 1].x},${height - padY} Z`
      : '';

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40 overflow-visible">
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E2E8F0"
          strokeWidth="1"
        />
        {areaPath && <path d={areaPath} fill="#EDE9FE" opacity="0.7" />}
        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#7C3AED"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}
        {coords.map((c) => (
          <g key={c.date}>
            <circle cx={c.x} cy={c.y} r="4" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={c.x}
              y={c.y - 9}
              textAnchor="middle"
              className="fill-slate-700 text-[10px] font-mono font-semibold"
            >
              {c.count}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex justify-between text-[10px] font-mono text-slate-500 px-2">
        <span>{points[0]?.date}</span>
        {points.length > 1 && <span>{points[points.length - 1]?.date}</span>}
      </div>
    </div>
  );
}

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

  const { kpis, byStatus, byCategory, byZone, byDepartment, byDate, aiMetrics } = overview;

  const maxZone = Math.max(...(byZone || []).map((x) => x.count), 1);
  const maxDept = Math.max(...(byDepartment || []).map((x) => x.total), 1);
  const categoryDonutItems = (byCategory || []).map((row) => ({
    label: row.category || 'Awaiting Classification',
    count: row.count,
  }));
  const statusDonutItems = (byStatus || []).map((row) => ({
    label: row.status,
    count: row.count,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Analytics Overview
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Live MongoDB aggregation across ticket volumes, category breakdown, zone hotspots, and AI triage accuracy.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Complaints</span>
            <BarChart3 className="w-4 h-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{kpis.totalComplaints}</p>
          <p className="text-xs text-slate-500 mt-1">{kpis.openComplaints} currently active</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Resolution Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold font-mono text-emerald-700 mt-2">
            {kpis.resolutionRate}%
          </p>
          <p className="text-xs text-slate-500 mt-1">{kpis.resolvedOrClosed} resolved/closed</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Resolution Time</span>
            <Clock className="w-4 h-4 text-blue-900" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold font-mono text-slate-900 mt-2">
            {kpis.avgResolutionHours !== null ? `${kpis.avgResolutionHours}h` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Submission to resolution</p>
        </div>

        <div className="bg-violet-50/70 border border-violet-200 rounded-xl p-5 shadow-sm">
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

      {/* Charts Row: Trend + Category Donut + Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Complaints Over Time</h2>
          <TrendLineChart points={byDate || []} />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Complaints by Category</h2>
          <DonutChart
            items={categoryDonutItems}
            totalLabel={String(kpis.totalComplaints)}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Lifecycle Status Overview</h2>
          <DonutChart
            items={statusDonutItems}
            totalLabel={String(kpis.totalComplaints)}
          />
        </div>
      </div>

      {/* Hotspots & Department Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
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

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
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
