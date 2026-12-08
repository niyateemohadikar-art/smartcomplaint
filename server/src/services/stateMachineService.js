import { COMPLAINT_STATUS, ROLES } from '../config/constants.js';

/**
 * Deterministic Finite State Machine for ResolveAI complaint lifecycle.
 * Maps: currentStatus -> { nextStatus: Set<allowedActorRoles> }
 */
const TRANSITION_MATRIX = Object.freeze({
  [COMPLAINT_STATUS.SUBMITTED]: {
    [COMPLAINT_STATUS.TRIAGED]: new Set(['SYSTEM_AI']),
    [COMPLAINT_STATUS.ASSIGNED]: new Set([ROLES.ADMIN]),
  },
  [COMPLAINT_STATUS.TRIAGED]: {
    [COMPLAINT_STATUS.ASSIGNED]: new Set([ROLES.ADMIN]),
  },
  [COMPLAINT_STATUS.ASSIGNED]: {
    [COMPLAINT_STATUS.IN_PROGRESS]: new Set([ROLES.DEPARTMENT_STAFF, ROLES.ADMIN]),
  },
  [COMPLAINT_STATUS.IN_PROGRESS]: {
    [COMPLAINT_STATUS.RESOLVED]: new Set([ROLES.DEPARTMENT_STAFF, ROLES.ADMIN]),
  },
  [COMPLAINT_STATUS.RESOLVED]: {
    [COMPLAINT_STATUS.CLOSED]: new Set([ROLES.ADMIN]),
    [COMPLAINT_STATUS.REOPENED]: new Set([ROLES.COMPLAINANT, ROLES.ADMIN]),
  },
  [COMPLAINT_STATUS.REOPENED]: {
    [COMPLAINT_STATUS.ASSIGNED]: new Set([ROLES.ADMIN]),
    [COMPLAINT_STATUS.IN_PROGRESS]: new Set([ROLES.DEPARTMENT_STAFF, ROLES.ADMIN]),
  },
  [COMPLAINT_STATUS.CLOSED]: {},
});

export function validateTransition(currentStatus, nextStatus, actorRole) {
  const allowedTargets = TRANSITION_MATRIX[currentStatus];
  if (!allowedTargets) {
    return {
      valid: false,
      statusCode: 400,
      code: 'INVALID_CURRENT_STATUS',
      message: `Unknown current complaint status: ${currentStatus}`,
    };
  }

  const allowedRoles = allowedTargets[nextStatus];
  if (!allowedRoles) {
    return {
      valid: false,
      statusCode: 400,
      code: 'INVALID_STATE_TRANSITION',
      message: `Invalid state transition from ${currentStatus} to ${nextStatus}`,
    };
  }

  if (!allowedRoles.has(actorRole)) {
    return {
      valid: false,
      statusCode: 403,
      code: 'FORBIDDEN_STATE_TRANSITION',
      message: `Role ${actorRole} is not authorized to transition complaint from ${currentStatus} to ${nextStatus}`,
    };
  }

  return { valid: true };
}

export function getAllowedNextStatuses(currentStatus, actorRole) {
  const allowedTargets = TRANSITION_MATRIX[currentStatus] || {};
  return Object.entries(allowedTargets)
    .filter(([, roles]) => roles.has(actorRole))
    .map(([status]) => status);
}
