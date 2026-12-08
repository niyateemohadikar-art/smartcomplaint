import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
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

      let rows = complaintsData.complaints || [];
      if (filterMode === 'assigned') {
        rows = rows.filter((c) =>
          [COMPLAINT_STATUS.ASSIGNED, COMPLAINT_STATUS.REOPENED].includes(c.status)
        );
      } else if (filterMode === 'in_progress') {
        rows = rows.filter((c) => c.status === COMPLAINT_STATUS.IN_PROGRESS);
      } else if (filterMode === 'resolved') {
        rows = rows.filter((c) =>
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {titleMap[filterMode]}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {user?.departmentId?.name || 'Operational Unit'} — open any ticket to start work or log a resolution summary.
          </p>
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="">All Priorities</option>
          {PRIORITY_LIST.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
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
