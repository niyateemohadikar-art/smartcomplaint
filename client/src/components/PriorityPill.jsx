import { COMPLAINT_STATUS, PRIORITY, PRIORITY_META } from '../utils/constants.js';

export function PriorityPill({ priority, status }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
  const isUnresolvedCritical =
    priority === PRIORITY.CRITICAL &&
    status !== COMPLAINT_STATUS.RESOLVED &&
    status !== COMPLAINT_STATUS.CLOSED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.classes}`}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        {isUnresolvedCritical && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${meta.dotClasses}`} />
      </span>
      <span>{meta.label}</span>
    </span>
  );
}
