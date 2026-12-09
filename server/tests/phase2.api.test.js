import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seed.js';
import { validateTransition } from '../src/services/stateMachineService.js';
import { COMPLAINT_STATUS, ROLES } from '../src/config/constants.js';

let mongod;
let httpServer;
let baseUrl;

async function api(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  process.env.JWT_SECRET = 'resolveai_test_jwt_secret_key_32chars_min';
  process.env.AI_SERVICE_URL = 'http://127.0.0.1:1';
  process.env.AI_TIMEOUT_MS = '250';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase();

  const app = createApp({ enableLogs: false });
  httpServer = app.listen(0);
  await new Promise((resolve) => httpServer.once('listening', resolve));
  const { port } = httpServer.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('Phase 2 FSM: enforces valid and invalid transitions across roles', () => {
  assert.equal(
    validateTransition(COMPLAINT_STATUS.SUBMITTED, COMPLAINT_STATUS.ASSIGNED, ROLES.ADMIN).valid,
    true
  );
  const staffClose = validateTransition(
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.CLOSED,
    ROLES.DEPARTMENT_STAFF
  );
  assert.equal(staffClose.valid, false);
  assert.equal(staffClose.statusCode, 403);

  const skipTransition = validateTransition(
    COMPLAINT_STATUS.SUBMITTED,
    COMPLAINT_STATUS.RESOLVED,
    ROLES.ADMIN
  );
  assert.equal(skipTransition.valid, false);
  assert.equal(skipTransition.statusCode, 400);
});

test('Phase 2 Auth: registration locks role to COMPLAINANT and login issues valid JWT', async () => {
  const reg = await api('/api/auth/register', {
    method: 'POST',
    body: {
      campusId: 'STU2026999',
      fullName: 'Test Student',
      email: 'test.student@campus.edu',
      password: 'Password@123',
      role: 'ADMIN', // Attempted privilege escalation must be ignored
    },
  });

  assert.equal(reg.status, 201);
  assert.equal(reg.data.data.user.role, ROLES.COMPLAINANT);
  assert.equal(reg.data.data.user.passwordHash, undefined);
  assert.ok(reg.data.data.token);

  const me = await api('/api/auth/me', { token: reg.data.data.token });
  assert.equal(me.status, 200);
  assert.equal(me.data.data.user.email, 'test.student@campus.edu');
});

test('Phase 2 End-to-End Lifecycle, RBAC, Ownership & Audit Trail Integrity', async () => {
  const loginComplainant = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@campus.edu', password: 'ResolveAI@2026' },
  });
  const loginOtherComplainant = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'priya.nair@campus.edu', password: 'ResolveAI@2026' },
  });
  const loginAdmin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@campus.edu', password: 'ResolveAI@2026' },
  });
  const loginElecStaff = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'staff.elec@campus.edu', password: 'ResolveAI@2026' },
  });
  const loginItStaff = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'staff.it@campus.edu', password: 'ResolveAI@2026' },
  });

  const studentToken = loginComplainant.data.data.token;
  const otherStudentToken = loginOtherComplainant.data.data.token;
  const adminToken = loginAdmin.data.data.token;
  const elecToken = loginElecStaff.data.data.token;
  const itToken = loginItStaff.data.data.token;

  // Reject NoSQL injection operator keys
  const badPayload = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Valid length title',
      description: { $gt: '' },
      campusZone: 'Academic Block C',
    },
  });
  assert.equal(badPayload.status, 400);
  assert.equal(badPayload.data.code, 'INVALID_INPUT_KEYS');

  // Create complaint as complainant
  const created = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Exposed electrical wiring near Block C stairwell',
      description: 'Sparking wire hanging from ceiling junction box on 2nd floor landing.',
      campusZone: 'Academic Block C',
    },
  });
  assert.equal(created.status, 201);
  const complaintId = created.data.data.complaint._id;
  assert.match(created.data.data.complaint.trackingCode, /^CMP-\d{4}-\d{5}$/);
  assert.equal(created.data.data.complaint.status, 'SUBMITTED');
  assert.equal(created.data.data.complaint.auditLogs.length, 1);

  // Other complainant cannot read ticket
  const otherRead = await api(`/api/complaints/${complaintId}`, { token: otherStudentToken });
  assert.equal(otherRead.status, 403);

  // Complainant cannot triage
  const studentTriage = await api(`/api/complaints/${complaintId}/triage`, {
    method: 'PATCH',
    token: studentToken,
    body: {
      category: 'Infrastructure & Maintenance',
      priority: 'CRITICAL',
      departmentCode: 'DEPT_ELEC_MAINT',
    },
  });
  assert.equal(studentTriage.status, 403);

  // Invalid transition before assignment (staff cannot mark RESOLVED from SUBMITTED)
  const invalidJump = await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'RESOLVED', resolutionSummary: 'Jumping straight to resolved.' },
  });
  assert.equal(invalidJump.status, 400);

  // Admin triages and assigns to Electrical & Civil Works with internal note
  const triaged = await api(`/api/complaints/${complaintId}/triage`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      category: 'Infrastructure & Maintenance',
      priority: 'CRITICAL',
      departmentCode: 'DEPT_ELEC_MAINT',
      note: 'Internal: Dispatch senior electrician immediately.',
      isInternal: true,
    },
  });
  assert.equal(triaged.status, 200);
  assert.equal(triaged.data.data.complaint.status, 'ASSIGNED');

  // IT staff (wrong department) cannot view or update Electrical ticket
  const wrongDeptGet = await api(`/api/complaints/${complaintId}`, { token: itToken });
  assert.equal(wrongDeptGet.status, 403);

  // Complainant sees sanitized auditLogs (internal admin note stripped)
  const studentGet = await api(`/api/complaints/${complaintId}`, { token: studentToken });
  assert.equal(studentGet.status, 200);
  assert.equal(studentGet.data.data.complaint.auditLogs.length, 1);

  // Electrical staff moves ticket to IN_PROGRESS
  const inProgress = await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: { status: 'IN_PROGRESS', note: 'Technician arrived on 2nd floor.' },
  });
  assert.equal(inProgress.status, 200);
  assert.equal(inProgress.data.data.complaint.status, 'IN_PROGRESS');

  // Missing resolutionSummary fails validation
  const missingSummary = await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: { status: 'RESOLVED', resolutionSummary: 'short' },
  });
  assert.equal(missingSummary.status, 400);

  // Electrical staff marks RESOLVED with summary
  const resolved = await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: {
      status: 'RESOLVED',
      resolutionSummary: 'Isolated circuit, replaced damaged junction box, and insulated wiring.',
    },
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.data.data.complaint.status, 'RESOLVED');

  // Electrical staff cannot CLOSE ticket (Admin-only)
  const staffCloseAttempt = await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: { status: 'CLOSED' },
  });
  assert.equal(staffCloseAttempt.status, 403);

  // Complainant reopens ticket
  const reopened = await api(`/api/complaints/${complaintId}/reopen`, {
    method: 'POST',
    token: studentToken,
    body: { reason: 'Junction box cover is still loose and hanging.' },
  });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.data.data.complaint.status, 'REOPENED');

  // Staff picks up reopened ticket -> IN_PROGRESS -> RESOLVED
  await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: { status: 'IN_PROGRESS', note: 'Re-inspecting junction box cover.' },
  });
  await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: {
      status: 'RESOLVED',
      resolutionSummary: 'Secured heavy-duty metallic junction box cover and tested load.',
    },
  });

  // Admin verifies and closes ticket
  const closed = await api(`/api/complaints/${complaintId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'CLOSED', note: 'Verified with Block C warden.' },
  });
  assert.equal(closed.status, 200);
  assert.equal(closed.data.data.complaint.status, 'CLOSED');
  const actions = closed.data.data.complaint.auditLogs.map((entry) => entry.action);
  assert.ok(actions.includes('COMPLAINT_CREATED'));
  assert.ok(actions.includes('DEPARTMENT_ASSIGNED'));
  assert.ok(actions.includes('COMPLAINT_REOPENED'));
  assert.ok(actions.includes('STATUS_CLOSED'));
});
