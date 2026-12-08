import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const aiServiceDir = path.resolve(__dirname, '..', '..', 'ai-service');
const pythonBin = path.join(aiServiceDir, '.venv', 'Scripts', 'python.exe');

let mongod;
let apiServer;
let apiBaseUrl;
let fastApiProc;
let fastApiPort;

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function waitForFastApi(port, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`FastAPI failed to start on port ${port} within ${timeoutMs}ms`);
}

async function startFastApi(port) {
  fastApiProc = spawn(
    pythonBin,
    ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(port)],
    { cwd: aiServiceDir, stdio: 'ignore' }
  );
  await waitForFastApi(port);
}

async function stopFastApi() {
  if (!fastApiProc) return;
  fastApiProc.kill();
  await new Promise((resolve) => setTimeout(resolve, 300));
  fastApiProc = null;
}

async function api(urlPath, { method = 'GET', token = null, body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${apiBaseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  process.env.JWT_SECRET = 'resolveai_test_jwt_secret_key_32chars_min';
  process.env.AI_TIMEOUT_MS = '2500';
  fastApiPort = await getFreePort();
  process.env.AI_SERVICE_URL = `http://127.0.0.1:${fastApiPort}`;
  await startFastApi(fastApiPort);

  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase();

  const app = createApp({ enableLogs: false });
  apiServer = app.listen(0);
  await new Promise((resolve) => apiServer.once('listening', resolve));
  apiBaseUrl = `http://127.0.0.1:${apiServer.address().port}`;
});

test.after(async () => {
  await stopFastApi();
  if (apiServer) await new Promise((resolve) => apiServer.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('Phase 6 E2E Scenarios A-D: Full-stack React-ready API + MongoDB + Live FastAPI', async () => {
  const studentLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@campus.edu', password: 'ResolveAI@2026' },
  });
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@campus.edu', password: 'ResolveAI@2026' },
  });
  const elecLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'staff.elec@campus.edu', password: 'ResolveAI@2026' },
  });

  const studentToken = studentLogin.data.data.token;
  const adminToken = adminLogin.data.data.token;
  const elecToken = elecLogin.data.data.token;

  // Scenario A: Student submits critical electrical hazard -> AI -> Admin confirms -> Staff resolves -> Admin closes
  const scenarioA = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Exposed electrical wiring near Block C stairwell',
      description: 'Sparking wire hanging from ceiling junction box on 2nd floor landing.',
      campusZone: 'Academic Block C',
    },
  });
  assert.equal(scenarioA.status, 201);
  const ticketA = scenarioA.data.data.complaint;
  assert.equal(ticketA.status, 'TRIAGED');
  assert.equal(ticketA.aiAnalysis.status, 'COMPLETED');
  assert.equal(ticketA.aiAnalysis.suggestedPriority, 'CRITICAL');
  assert.equal(ticketA.aiAnalysis.suggestedDepartmentCode, 'DEPT_ELEC_MAINT');

  // Scenario D check: Complainant blocked from Admin triage & Analytics
  const forbiddenTriage = await api(`/api/complaints/${ticketA._id}/triage`, {
    method: 'PATCH',
    token: studentToken,
    body: {
      category: 'Infrastructure & Maintenance',
      priority: 'CRITICAL',
      departmentCode: 'DEPT_ELEC_MAINT',
    },
  });
  assert.equal(forbiddenTriage.status, 403);

  const forbiddenAnalytics = await api('/api/analytics/overview', { token: studentToken });
  assert.equal(forbiddenAnalytics.status, 403);

  const staffAnalytics = await api('/api/analytics/overview', { token: elecToken });
  assert.equal(staffAnalytics.status, 403);

  // Admin confirms AI triage
  const assignedA = await api(`/api/complaints/${ticketA._id}/triage`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      category: ticketA.aiAnalysis.suggestedCategory,
      priority: ticketA.aiAnalysis.suggestedPriority,
      departmentCode: ticketA.aiAnalysis.suggestedDepartmentCode,
    },
  });
  assert.equal(assignedA.status, 200);
  assert.equal(assignedA.data.data.complaint.status, 'ASSIGNED');

  // Staff progresses & resolves, Admin closes
  await api(`/api/complaints/${ticketA._id}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: { status: 'IN_PROGRESS' },
  });
  await api(`/api/complaints/${ticketA._id}/status`, {
    method: 'PATCH',
    token: elecToken,
    body: {
      status: 'RESOLVED',
      resolutionSummary: 'Replaced damaged junction box and restored safe insulation.',
    },
  });
  const closedA = await api(`/api/complaints/${ticketA._id}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'CLOSED' },
  });
  assert.equal(closedA.status, 200);
  assert.equal(closedA.data.data.complaint.status, 'CLOSED');

  // Scenario B: Admin overrides AI suggestion -> logged in ai_feedback_logs & reflected in analytics
  const scenarioB = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Broken hostel corridor window latch creating security risk',
      description: 'Ground floor hostel room window lock broken allowing outside entry.',
      campusZone: 'Boys Hostel Complex',
    },
  });
  assert.equal(scenarioB.status, 201);
  const ticketB = scenarioB.data.data.complaint;
  assert.equal(ticketB.status, 'TRIAGED');

  const overriddenB = await api(`/api/complaints/${ticketB._id}/triage`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      category: 'Campus Security',
      priority: 'HIGH',
      departmentCode: 'DEPT_SECURITY',
      overrideReason: 'Ground floor perimeter breach requires immediate Campus Security response.',
    },
  });
  assert.equal(overriddenB.status, 200);
  assert.equal(overriddenB.data.data.complaint.aiAnalysis.wasOverriddenByHuman, true);

  // Scenario C: AI service offline during submission -> Zero data loss -> Admin manual triage succeeds
  await stopFastApi();
  const scenarioC = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Library Wi-Fi router blinking red on second floor',
      description: 'No internet connectivity across study cubicles since 2 PM.',
      campusZone: 'Central Library',
    },
  });
  assert.equal(scenarioC.status, 201);
  const ticketC = scenarioC.data.data.complaint;
  assert.equal(ticketC.status, 'SUBMITTED');
  assert.equal(ticketC.aiAnalysis.status, 'FAILED');

  const manualC = await api(`/api/complaints/${ticketC._id}/triage`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      category: 'IT & Network',
      priority: 'HIGH',
      departmentCode: 'DEPT_IT_NET',
      note: 'Manual triage while AI service offline.',
    },
  });
  assert.equal(manualC.status, 200);
  assert.equal(manualC.data.data.complaint.status, 'ASSIGNED');

  // Verify Analytics Overview & AI Feedback Audit reflect Scenarios A, B, C accurately
  const overview = await api('/api/analytics/overview', { token: adminToken });
  assert.equal(overview.status, 200);
  const { kpis, aiMetrics, byZone } = overview.data.data;
  assert.equal(kpis.totalComplaints, 3);
  assert.equal(kpis.resolvedOrClosed, 1);
  assert.equal(kpis.openComplaints, 2);
  assert.equal(aiMetrics.triagedWithAi, 2);
  assert.equal(aiMetrics.overrideCount, 1);
  assert.equal(aiMetrics.acceptanceRate, 50);
  assert.ok(byZone.some((z) => z.campusZone === 'Academic Block C'));

  const feedback = await api('/api/analytics/ai-feedback', { token: adminToken });
  assert.equal(feedback.status, 200);
  assert.equal(feedback.data.data.logs.length, 1);
  assert.equal(feedback.data.data.summary.acceptanceRate, 50);
});
