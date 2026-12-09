import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Clock, FilePlus2, MapPin } from 'lucide-react';
import { complaintsApi } from '../api/endpoints.js';
import { useAuth } from '../context/AuthContext.jsx';
import { COMPLAINT_STATUS, formatDateTime } from '../utils/constants.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { PriorityPill } from '../components/PriorityPill.jsx';
import { ComplaintDetailDrawer } from '../components/ComplaintDetailDrawer.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/UiStates.jsx';

export function StudentPortalPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const loadComplaints = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await complaintsApi.list({ limit: 50 });
      setComplaints(data.complaints || []);
    } catch (err) {
      setError(err.message || 'Failed to load your complaints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const totalCount = complaints.length;
  const activeCount = complaints.filter(
    (c) => ![COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED].includes(c.status)
  ).length;
  const resolvedCount = complaints.filter((c) =>
    [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED].includes(c.status)
  ).length;

  const handleUpdated = (updated) => {
    setComplaints((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
    setSelectedComplaint(updated);
  };

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="bg-gradient-to-r from-indigo-50 via-violet-50 to-blue-50 border border-indigo-200/80 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hello, {user?.fullName || 'Student'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track and manage your submitted campus complaints and transparent audit timelines here.
          </p>
        </div>

        <Link
          to="/portal/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          + New Complaint
        </Link>
      </div>

      {/* 3 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Complaints
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{totalCount}</p>
          </div>
          <span className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              In Progress / Active
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{activeCount}</p>
          </div>
          <span className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolved &amp; Closed
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{resolvedCount}</p>
          </div>
          <span className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* My Recent Complaints Table / List */}
      {loading ? (
        <LoadingState label="Loading your submitted grievances..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadComplaints} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No grievances submitted yet"
          description="Need help with IT, hostel facilities, infrastructure, or campus safety? Submit a structured grievance for rapid triage."
          action={
            <Link
              to="/portal/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              Submit First Complaint
            </Link>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">My Recent Complaints</h2>
            <span className="text-xs font-medium text-slate-500">
              Click any row to inspect timeline
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Tracking ID
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Title
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 hidden md:table-cell">
                    Zone &amp; Category
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Priority
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500 hidden lg:table-cell">
                    Date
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
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ticket.assignedDepartment?.name || 'Pending Triage'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell">
                      <p className="inline-flex items-center gap-1 text-xs text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {ticket.campusZone}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ticket.category || ticket.aiAnalysis?.suggestedCategory || 'Pending'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityPill priority={ticket.priority} status={ticket.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 hidden lg:table-cell whitespace-nowrap">
                      {formatDateTime(ticket.createdAt)}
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
        userRole={user?.role}
        onClose={() => setSelectedComplaint(null)}
        onUpdated={handleUpdated}
      />
    </div>
  );
}
