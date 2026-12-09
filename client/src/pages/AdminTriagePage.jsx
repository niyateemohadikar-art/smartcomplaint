import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, RefreshCw, Sparkles } from 'lucide-react';
import { complaintsApi, departmentsApi } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  AI_ANALYSIS_STATUS,
  CATEGORIES,
  COMPLAINT_STATUS,
  COMPLAINT_STATUS_LIST,
  PRIORITY_LIST,
  formatDateTime,
} from '../utils/constants.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { PriorityPill } from '../components/PriorityPill.jsx';
import { ComplaintDetailDrawer } from '../components/ComplaintDetailDrawer.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/UiStates.jsx';

export function AdminTriagePage({ mode = 'triage' }) {
  const { user } = useAuth();
  const { globalSearch = '', zoneFilter = '' } = useOutletContext() || {};
  const [complaints, setComplaints] = useState([]);
  const [allCountStats, setAllCountStats] = useState({
    total: 0,
    pendingTriage: 0,
    inProgress: 0,
    resolved: 0,
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [aiStatusFilter, setAiStatusFilter] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [complaintsData, deptsData] = await Promise.all([
        complaintsApi.list({
          limit: 100,
          sort: 'priority',
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          category: categoryFilter || undefined,
          aiStatus: aiStatusFilter || undefined,
          campusZone: zoneFilter || undefined,
          search: globalSearch || undefined,
        }),
        departmentsApi.list(),
      ]);

      const fetched = complaintsData.complaints || [];
      setAllCountStats({
        total: fetched.length,
        pendingTriage: fetched.filter((c) =>
          [
            COMPLAINT_STATUS.SUBMITTED,
            COMPLAINT_STATUS.TRIAGED,
            COMPLAINT_STATUS.REOPENED,
          ].includes(c.status)
        ).length,
        inProgress: fetched.filter((c) =>
          [COMPLAINT_STATUS.ASSIGNED, COMPLAINT_STATUS.IN_PROGRESS].includes(c.status)
        ).length,
        resolved: fetched.filter((c) =>
          [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED].includes(c.status)
        ).length,
      });

      let rows = fetched;
      if (mode === 'triage' && !statusFilter) {
        rows = fetched.filter((c) =>
          [
            COMPLAINT_STATUS.SUBMITTED,
            COMPLAINT_STATUS.TRIAGED,
            COMPLAINT_STATUS.REOPENED,
          ].includes(c.status)
        );
      }

      setComplaints(rows);
      setDepartments(deptsData.departments || []);
    } catch (err) {
      setError(err.message || 'Failed to load complaints queue.');
    } finally {
      setLoading(false);
    }
  }, [mode, statusFilter, priorityFilter, categoryFilter, aiStatusFilter, zoneFilter, globalSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdated = () => {
    loadData();
  };

  const handleRowUpdated = (updated) => {
    setSelectedComplaint(updated);
    handleUpdated();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'triage' ? 'Admin Dashboard & Triage Inbox' : 'All Campus Complaints'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {mode === 'triage'
              ? 'Review AI advisory recommendations, handle fallback tickets, and confirm departmental dispatch.'
              : 'Monitor full campus grievance operations across all lifecycle states.'}
          </p>
        </div>

        <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
          {complaints.length} {complaints.length === 1 ? 'ticket shown' : 'tickets shown'}
        </span>
      </div>

      {/* 4 Admin Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Matching
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{allCountStats.total}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Triage
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{allCountStats.pendingTriage}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assigned / Active
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{allCountStats.inProgress}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <RefreshCw className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolved / Closed
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{allCountStats.resolved}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="">
            {mode === 'triage' ? 'Needs Triage (Submitted/Triaged/Reopened)' : 'All Statuses'}
          </option>
          {COMPLAINT_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="">All Priorities</option>
          {PRIORITY_LIST.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={aiStatusFilter}
          onChange={(e) => setAiStatusFilter(e.target.value)}
          aria-label="Filter by AI status"
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="">All AI Statuses</option>
          {Object.values(AI_ANALYSIS_STATUS).map((aiSt) => (
            <option key={aiSt} value={aiSt}>
              AI: {aiSt}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading campus complaint records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title={mode === 'triage' ? 'Triage inbox is clear' : 'No matching complaints'}
          description={
            mode === 'triage'
              ? 'All incoming grievances have been reviewed and dispatched to departments.'
              : 'Adjust your status, priority, category, or search filters to see more tickets.'
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Tracking ID
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Complaint
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 hidden md:table-cell">
                    Zone &amp; AI Suggestion
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Priority
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 hidden lg:table-cell">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {complaints.map((ticket) => {
                  const aiFailed = ticket.aiAnalysis?.status === 'FAILED';
                  const aiCompleted = ticket.aiAnalysis?.status === 'COMPLETED';
                  const displayPriority =
                    ticket.status === COMPLAINT_STATUS.TRIAGED && ticket.aiAnalysis?.suggestedPriority
                      ? ticket.aiAnalysis.suggestedPriority
                      : ticket.priority;

                  return (
                    <tr
                      key={ticket._id}
                      onClick={() => setSelectedComplaint(ticket)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedComplaint(ticket);
                        }
                      }}
                      className="hover:bg-slate-50 cursor-pointer transition focus-visible:outline-none focus-visible:bg-blue-50/60"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {ticket.trackingCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 line-clamp-1">{ticket.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ticket.submittedBy?.fullName ? `${ticket.submittedBy.fullName} · ` : ''}
                          {ticket.assignedDepartment?.name ||
                            ticket.category ||
                            'Awaiting Human Assignment'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell">
                        <p className="text-xs font-medium text-slate-800">{ticket.campusZone}</p>
                        {aiCompleted && (
                          <p className="inline-flex items-center gap-1 text-[11px] text-violet-700 font-medium mt-0.5">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            {ticket.aiAnalysis.suggestedDepartmentCode} (
                            {Math.round((ticket.aiAnalysis.confidenceScore || 0) * 100)}%)
                          </p>
                        )}
                        {aiFailed && (
                          <p className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-medium mt-0.5">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            AI Unavailable — Manual Triage
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PriorityPill priority={displayPriority} status={ticket.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 hidden lg:table-cell whitespace-nowrap">
                        {formatDateTime(ticket.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ComplaintDetailDrawer
        complaint={selectedComplaint}
        departments={departments}
        userRole={user?.role}
        onClose={() => setSelectedComplaint(null)}
        onUpdated={handleRowUpdated}
      />
    </div>
  );
}
