import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Clock } from 'lucide-react';
import { complaintsApi, departmentsApi } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { COMPLAINT_STATUS, PRIORITY_LIST, formatDateTime } from '../utils/constants.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { PriorityPill } from '../components/PriorityPill.jsx';
import { ComplaintDetailDrawer } from '../components/ComplaintDetailDrawer.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/UiStates.jsx';

export function DeptQueuePage({ filterMode = 'assigned' }) {
  const { user } = useAuth();
  const { globalSearch = '', zoneFilter = '' } = useOutletContext() || {};
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ assigned: 0, inProgress: 0, resolved: 0 });
  const [departments, setDepartments] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const loadQueue = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [complaintsData, deptsData] = await Promise.all([
        complaintsApi.list({
          limit: 100,
          sort: 'priority',
          priority: priorityFilter || undefined,
          campusZone: zoneFilter || undefined,
          search: globalSearch || undefined,
        }),
        departmentsApi.list(),
      ]);

      const fetched = complaintsData.complaints || [];
      setStats({
        assigned: fetched.filter((c) =>
          [COMPLAINT_STATUS.ASSIGNED, COMPLAINT_STATUS.REOPENED].includes(c.status)
        ).length,
        inProgress: fetched.filter((c) => c.status === COMPLAINT_STATUS.IN_PROGRESS).length,
        resolved: fetched.filter((c) =>
          [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED].includes(c.status)
        ).length,
      });

      let rows = fetched;
      if (filterMode === 'assigned') {
        rows = fetched.filter((c) =>
          [COMPLAINT_STATUS.ASSIGNED, COMPLAINT_STATUS.REOPENED].includes(c.status)
        );
      } else if (filterMode === 'in_progress') {
        rows = fetched.filter((c) => c.status === COMPLAINT_STATUS.IN_PROGRESS);
      } else if (filterMode === 'resolved') {
        rows = fetched.filter((c) =>
          [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED].includes(c.status)
        );
      }

      setComplaints(rows);
      setDepartments(deptsData.departments || []);
    } catch (err) {
      setError(err.message || 'Failed to load department queue.');
    } finally {
      setLoading(false);
    }
  }, [filterMode, priorityFilter, zoneFilter, globalSearch]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleUpdated = (updated) => {
    setSelectedComplaint(updated);
    loadQueue();
  };

  const titleMap = {
    assigned: 'Assigned Department Queue',
    in_progress: 'Work In Progress',
    resolved: 'Resolved & Closed History',
  };

  return (
    <div className="space-y-5">
      {/* Greeting Banner */}
      <div className="bg-gradient-to-r from-indigo-50 via-violet-50 to-blue-50 border border-indigo-200/80 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hello, {user?.fullName || 'Department Staff'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {user?.departmentId?.name || 'Operational Unit'} — {titleMap[filterMode]}.
          </p>
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shrink-0"
        >
          <option value="">All Priorities</option>
          {PRIORITY_LIST.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* 3 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assigned / Reopened
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.assigned}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              In Progress
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.inProgress}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolved
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.resolved}</p>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading departmental tickets..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadQueue} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No tickets in this queue"
          description="Tickets dispatched to your department by administration will appear here."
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
                    Campus Zone
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Priority
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 hidden lg:table-cell">
                    Updated
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {complaints.map((ticket) => (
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
                    className="hover:bg-slate-50 cursor-pointer transition"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {ticket.trackingCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900 line-clamp-1">{ticket.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{ticket.category}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 hidden md:table-cell">
                      {ticket.campusZone}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityPill priority={ticket.priority} status={ticket.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 hidden lg:table-cell whitespace-nowrap">
                      {formatDateTime(ticket.updatedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="inline-block px-3 py-1 rounded-lg bg-slate-100 hover:bg-blue-600 hover:text-white text-xs font-semibold text-slate-700 transition">
                        Update
                      </span>
                    </td>
                  </tr>
                ))}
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
        onUpdated={handleUpdated}
      />
    </div>
  );
}
