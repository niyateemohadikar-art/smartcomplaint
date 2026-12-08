import { useEffect, useState } from 'react';
import { Building2, MapPin, RotateCcw, UserCheck, X } from 'lucide-react';
import {
  CATEGORIES,
  COMPLAINT_STATUS,
  PRIORITY_LIST,
  ROLES,
  formatDateTime,
} from '../utils/constants.js';
import { complaintsApi } from '../api/endpoints.js';
import { StatusBadge } from './StatusBadge.jsx';
import { PriorityPill } from './PriorityPill.jsx';
import { AiAdvisoryCard } from './AiAdvisoryCard.jsx';
import { FallbackAlertBanner } from './FallbackAlertBanner.jsx';
import { AuditTimeline } from './AuditTimeline.jsx';

export function ComplaintDetailDrawer({
  complaint,
  departments = [],
  userRole,
  onClose,
  onUpdated,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [retryingAi, setRetryingAi] = useState(false);
  const [actionError, setActionError] = useState('');

  // Manual triage state (used when AI failed or ticket has no AI completion)
  const [manualCategory, setManualCategory] = useState(CATEGORIES[0]);
  const [manualPriority, setManualPriority] = useState('MEDIUM');
  const [manualDepartmentCode, setManualDepartmentCode] = useState('');
  const [manualNote, setManualNote] = useState('');

  // Staff / Admin status action state
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [statusNote, setStatusNote] = useState('');

  // Complainant reopen state
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  useEffect(() => {
    if (!complaint) return;
    setActionError('');
    setManualCategory(complaint.category || CATEGORIES[0]);
    setManualPriority(complaint.priority || 'MEDIUM');
    setManualDepartmentCode(
      complaint.assignedDepartment?.code || departments[0]?.code || ''
    );
    setManualNote('');
    setResolutionSummary('');
    setStatusNote('');
    setReopenOpen(false);
    setReopenReason('');
  }, [complaint?._id, departments]);

  useEffect(() => {
    if (!complaint) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [complaint, onClose]);

  if (!complaint) return null;

  const isAdmin = userRole === ROLES.ADMIN;
  const isStaff = userRole === ROLES.DEPARTMENT_STAFF;
  const isComplainant = userRole === ROLES.COMPLAINANT;

  const canAdminTriage =
    isAdmin &&
    [
      COMPLAINT_STATUS.SUBMITTED,
      COMPLAINT_STATUS.TRIAGED,
      COMPLAINT_STATUS.REOPENED,
    ].includes(complaint.status);

  const handleTriage = async (payload) => {
    try {
      setSubmitting(true);
      setActionError('');
      const data = await complaintsApi.triage(complaint._id, payload);
      onUpdated?.(data.complaint);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualAssignSubmit = (e) => {
    e.preventDefault();
    if (!manualDepartmentCode) {
      setActionError('Select a target department to assign.');
      return;
    }
    handleTriage({
      category: manualCategory,
      priority: manualPriority,
      departmentCode: manualDepartmentCode,
      note: manualNote.trim() || 'Manual administrative triage assignment.',
    });
  };

  const handleRetryAi = async () => {
    try {
      setRetryingAi(true);
      setActionError('');
      const data = await complaintsApi.retryAi(complaint._id);
      onUpdated?.(data.complaint);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setRetryingAi(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    try {
      setSubmitting(true);
      setActionError('');
      const data = await complaintsApi.updateStatus(complaint._id, {
        status: nextStatus,
        note: statusNote.trim() || undefined,
        resolutionSummary:
          nextStatus === COMPLAINT_STATUS.RESOLVED
            ? resolutionSummary.trim()
            : undefined,
      });
      onUpdated?.(data.complaint);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    if (reopenReason.trim().length < 5) {
      setActionError('Please enter a reason (min 5 characters) to reopen this complaint.');
      return;
    }
    try {
      setSubmitting(true);
      setActionError('');
      const data = await complaintsApi.reopen(complaint._id, {
        reason: reopenReason.trim(),
      });
      onUpdated?.(data.complaint);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Complaint details ${complaint.trackingCode}`}
        className="relative w-full max-w-[520px] bg-white border-l border-slate-200 h-full shadow-2xl flex flex-col z-10"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-white">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                {complaint.trackingCode}
              </span>
              <StatusBadge status={complaint.status} />
              <PriorityPill priority={complaint.priority} status={complaint.status} />
            </div>
            <h3 className="text-base font-semibold text-slate-900 leading-snug">
              {complaint.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {actionError && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg px-3.5 py-2.5 font-medium">
              {actionError}
            </div>
          )}

          {/* Metadata Summary */}
          <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="text-slate-500 block">Campus Zone</span>
                <span className="font-medium text-slate-900">{complaint.campusZone}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="text-slate-500 block">Assigned Department</span>
                <span className="font-medium text-slate-900">
                  {complaint.assignedDepartment?.name || 'Pending Assignment'}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="text-slate-500 block">Category</span>
                <span className="font-medium text-slate-900">
                  {complaint.category || 'Awaiting Admin Confirmation'}
                </span>
              </div>
            </div>
            <div>
              <span className="text-slate-500 block">Submitted On</span>
              <span className="font-medium text-slate-900">
                {formatDateTime(complaint.createdAt)}
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Complaint Description
            </h4>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {complaint.description}
            </p>
          </div>

          {/* Evidence Attachments */}
          {complaint.attachments?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Submitted Evidence
              </h4>
              <div className="grid grid-cols-2 gap-3">
                {complaint.attachments.map((att, index) => (
                  <a
                    key={`${att.fileUrl}-${index}`}
                    href={att.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block border border-slate-200 rounded-lg overflow-hidden hover:border-blue-400 transition"
                  >
                    <img
                      src={att.fileUrl}
                      alt={att.fileName}
                      className="w-full h-28 object-cover bg-slate-100"
                    />
                    <span className="block px-2 py-1 text-[11px] text-slate-600 truncate">
                      {att.fileName}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* AI Advisory / Fallback Section (Admin & Staff) */}
          {(isAdmin || isStaff) && (
            <>
              {complaint.aiAnalysis?.status === 'FAILED' && (
                <FallbackAlertBanner
                  failureReason={complaint.aiAnalysis.failureReason}
                  isAdmin={isAdmin}
                  retrying={retryingAi}
                  onRetry={handleRetryAi}
                />
              )}

              <AiAdvisoryCard
                complaint={complaint}
                departments={departments}
                isAdmin={isAdmin}
                canTriage={canAdminTriage}
                submitting={submitting}
                onAcceptAndAssign={handleTriage}
                onOverrideAndReassign={handleTriage}
              />

              {canAdminTriage && complaint.aiAnalysis?.status !== 'COMPLETED' && (
                <form
                  onSubmit={handleManualAssignSubmit}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
                >
                  <h4 className="text-sm font-semibold text-slate-900">
                    Manual Triage &amp; Department Assignment
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={manualCategory}
                        onChange={(e) => setManualCategory(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Priority
                      </label>
                      <select
                        value={manualPriority}
                        onChange={(e) => setManualPriority(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        {PRIORITY_LIST.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Target Department
                    </label>
                    <select
                      value={manualDepartmentCode}
                      onChange={(e) => setManualDepartmentCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {departments.map((dept) => (
                        <option key={dept._id} value={dept.code}>
                          {dept.name} ({dept.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Triage Note
                    </label>
                    <input
                      type="text"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      placeholder="Optional dispatch instructions..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {submitting ? 'Assigning...' : 'Assign to Department'}
                  </button>
                </form>
              )}
            </>
          )}

          {/* Operational Resolution Controls (Department Staff / Admin) */}
          {(isStaff || isAdmin) &&
            [
              COMPLAINT_STATUS.ASSIGNED,
              COMPLAINT_STATUS.IN_PROGRESS,
              COMPLAINT_STATUS.REOPENED,
              COMPLAINT_STATUS.RESOLVED,
            ].includes(complaint.status) && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">Operational Actions</h4>

                {(complaint.status === COMPLAINT_STATUS.ASSIGNED ||
                  complaint.status === COMPLAINT_STATUS.REOPENED) && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional dispatch / inspection note..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleStatusChange(COMPLAINT_STATUS.IN_PROGRESS)}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      {submitting ? 'Updating...' : 'Start Work (Mark In Progress)'}
                    </button>
                  </div>
                )}

                {complaint.status === COMPLAINT_STATUS.IN_PROGRESS && (
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Resolution Summary (Required, min 10 chars)
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionSummary}
                      onChange={(e) => setResolutionSummary(e.target.value)}
                      placeholder="Describe root cause, corrective action taken, and verification..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      disabled={submitting || resolutionSummary.trim().length < 10}
                      onClick={() => handleStatusChange(COMPLAINT_STATUS.RESOLVED)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      {submitting ? 'Submitting...' : 'Mark as Resolved'}
                    </button>
                  </div>
                )}

                {complaint.status === COMPLAINT_STATUS.RESOLVED && isAdmin && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional closure verification note..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleStatusChange(COMPLAINT_STATUS.CLOSED)}
                      className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      {submitting ? 'Closing...' : 'Verify & Close Complaint'}
                    </button>
                  </div>
                )}
              </div>
            )}

          {/* Complainant Reopen Control */}
          {(isComplainant || isAdmin) && complaint.status === COMPLAINT_STATUS.RESOLVED && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Issue still unresolved? You can reopen this ticket for follow-up.
                </p>
                <button
                  type="button"
                  onClick={() => setReopenOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 text-xs font-semibold shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reopen Issue
                </button>
              </div>

              {reopenOpen && (
                <form onSubmit={handleReopenSubmit} className="space-y-2.5 pt-1">
                  <textarea
                    rows={2}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Explain why the issue persists..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {submitting ? 'Reopening...' : 'Submit Reopen Request'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Chronological Audit Timeline */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Chronological Audit Timeline
            </h4>
            <AuditTimeline
              auditLogs={complaint.auditLogs}
              resolutionSummary={complaint.resolutionSummary}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
