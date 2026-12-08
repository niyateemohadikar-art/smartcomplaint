export const ROLES = Object.freeze({
  COMPLAINANT: 'COMPLAINANT',
  DEPARTMENT_STAFF: 'DEPARTMENT_STAFF',
  ADMIN: 'ADMIN',
});

export const COMPLAINT_STATUS = Object.freeze({
  SUBMITTED: 'SUBMITTED',
  TRIAGED: 'TRIAGED',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
});

export const COMPLAINT_STATUS_LIST = Object.freeze(Object.values(COMPLAINT_STATUS));

export const PRIORITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
});

export const PRIORITY_LIST = Object.freeze(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);

export const CATEGORIES = Object.freeze([
  'IT & Network',
  'Infrastructure & Maintenance',
  'Hostel & Dining',
  'Sanitation & Housekeeping',
  'Campus Security',
  'Academic Administration',
]);

export const CAMPUS_ZONES = Object.freeze([
  'Academic Block A',
  'Academic Block B',
  'Academic Block C',
  'Central Library',
  'Computer Center & Labs',
  'Boys Hostel Complex',
  'Girls Hostel Complex',
  'Central Dining Hall',
  'Sports Complex & Grounds',
  'Administration Building',
  'Main Gate & Parking',
]);

export const AI_ANALYSIS_STATUS = Object.freeze({
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
});

export const STATUS_META = {
  SUBMITTED: {
    label: 'Submitted',
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  TRIAGED: {
    label: 'AI Triaged',
    classes: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  ASSIGNED: {
    label: 'Assigned',
    classes: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  RESOLVED: {
    label: 'Resolved',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  CLOSED: {
    label: 'Closed',
    classes: 'bg-teal-50 text-teal-900 border-teal-200',
  },
  REOPENED: {
    label: 'Reopened',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const PRIORITY_META = {
  CRITICAL: {
    label: 'CRITICAL',
    classes: 'bg-red-100 text-red-900 border-red-300',
    dotClasses: 'bg-red-600',
  },
  HIGH: {
    label: 'HIGH',
    classes: 'bg-orange-100 text-orange-900 border-orange-300',
    dotClasses: 'bg-orange-600',
  },
  MEDIUM: {
    label: 'MEDIUM',
    classes: 'bg-sky-100 text-sky-900 border-sky-300',
    dotClasses: 'bg-sky-600',
  },
  LOW: {
    label: 'LOW',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClasses: 'bg-slate-500',
  },
};

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function getRoleHomeRoute(role) {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/triage';
    case ROLES.DEPARTMENT_STAFF:
      return '/staff/queue';
    case ROLES.COMPLAINANT:
    default:
      return '/portal';
  }
}
