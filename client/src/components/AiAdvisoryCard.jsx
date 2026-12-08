import { useEffect, useState } from 'react';
import { Check, Edit3, Sparkles } from 'lucide-react';
import { CATEGORIES, PRIORITY_LIST } from '../utils/constants.js';
import { PriorityPill } from './PriorityPill.jsx';

export function AiAdvisoryCard({
  complaint,
  departments = [],
  isAdmin = false,
  canTriage = false,
  submitting = false,
  onAcceptAndAssign,
  onOverrideAndReassign,
}) {
  const ai = complaint?.aiAnalysis;
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [category, setCategory] = useState(ai?.suggestedCategory || CATEGORIES[0]);
  const [priority, setPriority] = useState(ai?.suggestedPriority || 'MEDIUM');
  const [departmentCode, setDepartmentCode] = useState(
    ai?.suggestedDepartmentCode || departments[0]?.code || ''
  );
  const [overrideReason, setOverrideReason] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setOverrideOpen(false);
    setCategory(ai?.suggestedCategory || complaint?.category || CATEGORIES[0]);
    setPriority(ai?.suggestedPriority || complaint?.priority || 'MEDIUM');
    setDepartmentCode(
      ai?.suggestedDepartmentCode ||
        complaint?.assignedDepartment?.code ||
        departments[0]?.code ||
        ''
    );
    setOverrideReason('');
    setFormError('');
  }, [complaint?._id, ai?.suggestedCategory, ai?.suggestedPriority, ai?.suggestedDepartmentCode, departments]);

  if (!ai || ai.status === 'FAILED') {
    return null;
  }

  if (ai.status === 'PENDING') {
    return (
      <div className="bg-violet-50/70 border border-violet-200 rounded-lg p-4">
        <div className="flex items-center gap-2 text-violet-800 text-sm font-semibold">
          <Sparkles className="w-4 h-4 animate-pulse" aria-hidden="true" />
          <span>AI Triage Analysis Pending</span>
        </div>
        <p className="text-xs text-violet-700 mt-1">
          Awaiting automated category and priority suggestion.
        </p>
      </div>
    );
  }

  const confidencePct =
    typeof ai.confidenceScore === 'number' ? Math.round(ai.confidenceScore * 100) : null;

  const handleAccept = () => {
    if (!ai.suggestedCategory || !ai.suggestedPriority || !ai.suggestedDepartmentCode) return;
    onAcceptAndAssign?.({
      category: ai.suggestedCategory,
      priority: ai.suggestedPriority,
      departmentCode: ai.suggestedDepartmentCode,
      note: 'Admin confirmed AI triage recommendation.',
    });
  };

  const handleOverrideSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    if (!departmentCode) {
      setFormError('Please select a target department.');
      return;
    }
    const isDiff =
      category !== ai.suggestedCategory ||
      priority !== ai.suggestedPriority ||
      departmentCode !== ai.suggestedDepartmentCode;

    if (isDiff && overrideReason.trim().length < 5) {
      setFormError('Please provide a brief rationale (min 5 chars) for overriding AI triage.');
      return;
    }

    onOverrideAndReassign?.({
      category,
      priority,
      departmentCode,
      overrideReason: overrideReason.trim() || 'Manual administrative triage assignment.',
    });
  };

  return (
    <div className="bg-violet-50/70 border border-violet-200 rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-violet-600 text-white">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <h4 className="text-sm font-semibold text-violet-950">AI Triage Recommendation</h4>
        </div>
        <div className="flex items-center gap-1.5">
          {ai.modelVersion && (
            <span className="px-2 py-0.5 rounded bg-white border border-violet-200 font-mono text-xs text-violet-800">
              {ai.modelVersion}
            </span>
          )}
          {confidencePct !== null && (
            <span className="px-2 py-0.5 rounded bg-violet-600 text-white font-mono text-xs font-medium">
              {confidencePct}% Confidence
            </span>
          )}
        </div>
      </div>

      {ai.requiresManualReview && (
        <div className="px-3 py-1.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
          Low confidence score — manual human verification recommended.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="bg-white/90 border border-violet-100 rounded-md p-2.5">
          <span className="block text-slate-500 uppercase font-semibold tracking-wider text-[10px]">
            Suggested Category
          </span>
          <span className="block text-slate-900 font-semibold mt-0.5">
            {ai.suggestedCategory}
          </span>
          {ai.suggestedSubCategory && (
            <span className="block text-slate-500 mt-0.5">{ai.suggestedSubCategory}</span>
          )}
        </div>

        <div className="bg-white/90 border border-violet-100 rounded-md p-2.5">
          <span className="block text-slate-500 uppercase font-semibold tracking-wider text-[10px]">
            Estimated Priority
          </span>
          <div className="mt-1">
            <PriorityPill priority={ai.suggestedPriority} status={complaint.status} />
          </div>
        </div>

        <div className="bg-white/90 border border-violet-100 rounded-md p-2.5">
          <span className="block text-slate-500 uppercase font-semibold tracking-wider text-[10px]">
            Recommended Dept
          </span>
          <span className="block text-slate-900 font-semibold mt-0.5">
            {ai.suggestedDepartmentName || ai.suggestedDepartmentCode}
          </span>
          {ai.suggestedDepartmentCode && (
            <span className="block font-mono text-[11px] text-violet-700 mt-0.5">
              {ai.suggestedDepartmentCode}
            </span>
          )}
        </div>
      </div>

      {ai.rationale && (
        <p className="text-xs text-violet-900 bg-white/70 border border-violet-100 rounded-md px-3 py-2 leading-relaxed">
          <span className="font-semibold">Rationale:</span> {ai.rationale}
        </p>
      )}

      {ai.wasOverriddenByHuman && (
        <p className="text-xs font-medium text-amber-800">
          Note: An administrator overrode this AI advisory during triage (logged for accuracy audit).
        </p>
      )}

      {isAdmin && canTriage && (
        <div className="pt-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleAccept}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Accept &amp; Assign
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setOverrideOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              {overrideOpen ? 'Cancel Override' : 'Override & Reassign'}
            </button>
          </div>

          {overrideOpen && (
            <form
              onSubmit={handleOverrideSubmit}
              className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                  value={departmentCode}
                  onChange={(e) => setDepartmentCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {departments.map((dept) => (
                    <option key={dept._id || dept.code} value={dept.code}>
                      {dept.name} ({dept.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Override Rationale (logged to AI Feedback Audit)
                </label>
                <textarea
                  rows={2}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Explain why the category, priority, or department was adjusted..."
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {formError && <p className="text-xs text-red-700 font-medium">{formError}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Assigning...' : 'Confirm Override & Assign'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
