import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, FilePlus2, MapPin } from 'lucide-react';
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Complaints</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track live resolution progress and review transparent audit updates.
          </p>
        </div>

        <Link
          to="/portal/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          Submit New Grievance
        </Link>
      </div>

      {/* Summary Stat Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Tickets
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{activeCount}</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
            In Progress / Queue
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolved &amp; Closed Tickets
            </p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{resolvedCount}</p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            Completed
          </span>
        </div>
      </div>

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
        <div className="space-y-3">
          {complaints.map((ticket) => (
            <button
              key={ticket._id}
              type="button"
              onClick={() => setSelectedComplaint(ticket)}
              className="w-full text-left bg-white border border-slate-200 hover:border-blue-400 rounded-xl p-5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                    {ticket.trackingCode}
                  </span>
                  <StatusBadge status={ticket.status} />
                  <PriorityPill priority={ticket.priority} status={ticket.status} />
                </div>

                <h2 className="text-base font-semibold text-slate-900 truncate">
                  {ticket.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    {ticket.campusZone}
                  </span>
                  <span>
                    Dept:{' '}
                    <strong className="font-medium text-slate-800">
                      {ticket.assignedDepartment?.name || 'Pending Triage'}
                    </strong>
                  </span>
                  <span>Submitted {formatDateTime(ticket.createdAt)}</span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 shrink-0">
                Inspect Timeline
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>
          ))}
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
