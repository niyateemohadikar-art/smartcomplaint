export const ROLES = Object.freeze({
  COMPLAINANT: 'COMPLAINANT',
  DEPARTMENT_STAFF: 'DEPARTMENT_STAFF',
  ADMIN: 'ADMIN',
});

export const ROLE_LIST = Object.freeze(Object.values(ROLES));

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

export const PRIORITY_LIST = Object.freeze(Object.values(PRIORITY));

export const PRIORITY_WEIGHT = Object.freeze({
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
});

export const CATEGORIES = Object.freeze([
  'IT & Network',
  'Infrastructure & Maintenance',
  'Hostel & Dining',
  'Sanitation & Housekeeping',
  'Campus Security',
  'Academic Administration',
]);

export const AI_ANALYSIS_STATUS = Object.freeze({
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
});

export const AI_ANALYSIS_STATUS_LIST = Object.freeze(Object.values(AI_ANALYSIS_STATUS));

export const AUDIT_ACTOR_ROLES = Object.freeze([
  'COMPLAINANT',
  'DEPARTMENT_STAFF',
  'ADMIN',
  'SYSTEM_AI',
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

export const DEFAULT_DEPARTMENTS = Object.freeze([
  {
    code: 'DEPT_IT_NET',
    name: 'IT & Network Services',
    description: 'Manages campus Wi-Fi, LMS access, lab workstations, projectors, and network infrastructure.',
    category: 'IT & Network',
    slaHours: { CRITICAL: 4, HIGH: 12, MEDIUM: 48, LOW: 96 },
  },
  {
    code: 'DEPT_ELEC_MAINT',
    name: 'Electrical & Civil Works',
    description: 'Handles power outages, wiring hazards, HVAC, plumbing, lighting, and structural repairs.',
    category: 'Infrastructure & Maintenance',
    slaHours: { CRITICAL: 4, HIGH: 24, MEDIUM: 72, LOW: 168 },
  },
  {
    code: 'DEPT_HOSTEL_DINING',
    name: 'Hostel & Dining Operations',
    description: 'Oversees residential room maintenance, mess hygiene, food quality, and hostel facilities.',
    category: 'Hostel & Dining',
    slaHours: { CRITICAL: 4, HIGH: 16, MEDIUM: 48, LOW: 120 },
  },
  {
    code: 'DEPT_SANITATION',
    name: 'Sanitation & Housekeeping',
    description: 'Maintains washroom cleanliness, waste collection, pest control, and campus janitorial standards.',
    category: 'Sanitation & Housekeeping',
    slaHours: { CRITICAL: 6, HIGH: 12, MEDIUM: 36, LOW: 72 },
  },
  {
    code: 'DEPT_SECURITY',
    name: 'Campus Security & Safety',
    description: 'Responds to campus safety incidents, access control failures, CCTV issues, and emergency hazards.',
    category: 'Campus Security',
    slaHours: { CRITICAL: 2, HIGH: 8, MEDIUM: 24, LOW: 72 },
  },
  {
    code: 'DEPT_ACAD_ADMIN',
    name: 'Academic Administration',
    description: 'Handles transcript requests, timetable clashes, exam cell queries, ID cards, and administrative records.',
    category: 'Academic Administration',
    slaHours: { CRITICAL: 12, HIGH: 24, MEDIUM: 72, LOW: 168 },
  },
]);
