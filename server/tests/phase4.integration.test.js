import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seed.js';
import { AiFeedbackLog } from '../src/models/index.js';

let mongod;
let apiServer;
let apiBaseUrl;
let mockAiServer;
let mockAiMode = 'healthy'; // 'healthy' | 'slow' | 'error' | 'offline'
let mockAiPort;

async function api(path, { method = 'GET', token = null, body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

function startMockAiServer(port = 0) {
  return new Promise((resolve) => {
    mockAiServer = http.createServer((req, res) => {
      if (req.method === 'POST' && req.url === '/api/v1/analyze') {
        let raw = '';
        req.on('data', (chunk) => {
          raw += chunk;
        });
        req.on('end', () => {
          const payload = JSON.parse(raw || '{}');
          if (mockAiMode === 'error') {
            res.writeHead(503, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ detail: 'Model overloaded' }));
            return;
          }
          if (mockAiMode === 'slow') {
            setTimeout(() => {
              if (!res.writableEnded) {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'too-late' }));
              }
            }, 600);
            return;
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              complaintId: payload.complaintId,
              classification: {
                category: 'Infrastructure & Maintenance',
                subCategory: 'Electrical Hazard',
                confidence: 0.95,
              },
              priorityEstimation: {
                level: 'CRITICAL',
                score: 0.94,
                rationale: 'Detected active sparking wiring hazard in stairwell.',
              },
              routingRecommendation: {
                departmentCode: 'DEPT_ELEC_MAINT',
                departmentName: 'Electrical & Civil Works',
                confidence: 0.92,
              },
              requiresManualReview: false,
              modelVersion: 'v1.0.0',
            })
          );
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    mockAiServer.listen(port, '127.0.0.1', () => {
      mockAiPort = mockAiServer.address().port;
      resolve();
    });
  });
}

test.before(async () => {
  process.env.JWT_SECRET = 'resolveai_test_jwt_secret_key_32chars_min';
  process.env.AI_TIMEOUT_MS = '250';
  await startMockAiServer(0);
  process.env.AI_SERVICE_URL = `http://127.0.0.1:${mockAiPort}`;

  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase();

  const app = createApp({ enableLogs: false });
  apiServer = app.listen(0);
  await new Promise((resolve) => apiServer.once('listening', resolve));
  apiBaseUrl = `http://127.0.0.1:${apiServer.address().port}`;
});

test.after(async () => {
  if (apiServer) await new Promise((resolve) => apiServer.close(resolve));
  if (mockAiServer?.listening) await new Promise((resolve) => mockAiServer.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('Phase 4: AI healthy -> auto-triages to TRIAGED and Admin accept logs no override', async () => {
  mockAiMode = 'healthy';
  const studentLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@campus.edu', password: 'ResolveAI@2026' },
  });
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@campus.edu', password: 'ResolveAI@2026' },
  });

  const studentToken = studentLogin.data.data.token;
  const adminToken = adminLogin.data.data.token;

  const created = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Exposed electrical wiring near Block C stairwell',
      description: 'Sparking wire hanging from ceiling junction box on 2nd floor.',
      campusZone: 'Academic Block C',
    },
  });

  assert.equal(created.status, 201);
  const ticket = created.data.data.complaint;
  assert.equal(ticket.status, 'TRIAGED');
  assert.equal(ticket.aiAnalysis.status, 'COMPLETED');
  assert.equal(ticket.aiAnalysis.suggestedCategory, 'Infrastructure & Maintenance');
  assert.equal(ticket.aiAnalysis.suggestedPriority, 'CRITICAL');
  assert.equal(ticket.aiAnalysis.suggestedDepartmentCode, 'DEPT_ELEC_MAINT');
  assert.equal(ticket.assignedDepartment, null); // Strictly advisory until Admin confirms!

  // Admin accepts AI suggestion
  const triaged = await api(`/api/complaints/${ticket._id}/triage`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      category: 'Infrastructure & Maintenance',
      priority: 'CRITICAL',
      departmentCode: 'DEPT_ELEC_MAINT',
    },
  });

  assert.equal(triaged.status, 200);
  assert.equal(triaged.data.data.complaint.status, 'ASSIGNED');
  assert.equal(triaged.data.data.complaint.aiAnalysis.wasOverriddenByHuman, false);
  const overrideLogs = await AiFeedbackLog.countDocuments({ complaintId: ticket._id });
  assert.equal(overrideLogs, 0);
});

test('Phase 4: AI timeout & offline fallback -> 201 Created with FAILED status, retry-ai recovers', async () => {
  const studentLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'aarav.sharma@campus.edu', password: 'ResolveAI@2026' },
  });
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@campus.edu', password: 'ResolveAI@2026' },
  });
  const studentToken = studentLogin.data.data.token;
  const adminToken = adminLogin.data.data.token;

  // 1) Timeout scenario
  mockAiMode = 'slow';
  const timedOut = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Power flicker in Block A lab',
      description: 'Voltage spikes affecting computers in Room 102.',
      campusZone: 'Academic Block A',
    },
  });
  assert.equal(timedOut.status, 201);
  assert.equal(timedOut.data.data.complaint.status, 'SUBMITTED');
  assert.equal(timedOut.data.data.complaint.aiAnalysis.status, 'FAILED');
  assert.equal(timedOut.data.data.complaint.aiAnalysis.failureReason, 'AI_TIMEOUT');

  // 2) Offline scenario
  await new Promise((resolve) => mockAiServer.close(resolve));
  const offlineCreated = await api('/api/complaints', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Broken switchboard in Block C corridor',
      description: 'Loose electrical socket near drinking fountain.',
      campusZone: 'Academic Block C',
    },
  });
  assert.equal(offlineCreated.status, 201);
  assert.equal(offlineCreated.data.data.complaint.status, 'SUBMITTED');
  assert.equal(offlineCreated.data.data.complaint.aiAnalysis.status, 'FAILED');
  assert.equal(offlineCreated.data.data.complaint.aiAnalysis.failureReason, 'AI_UNAVAILABLE');

  // Restart AI service on same port
  await startMockAiServer(mockAiPort);
  mockAiMode = 'healthy';

  // Complainant cannot call retry-ai
  const forbiddenRetry = await api(
    `/api/complaints/${offlineCreated.data.data.complaint._id}/retry-ai`,
    { method: 'POST', token: studentToken }
  );
  assert.equal(forbiddenRetry.status, 403);

  // Admin triggers retry-ai -> recovers to TRIAGED + COMPLETED
  const retried = await api(
    `/api/complaints/${offlineCreated.data.data.complaint._id}/retry-ai`,
    { method: 'POST', token: adminToken }
  );
  assert.equal(retried.status, 200);
  assert.equal(retried.data.data.complaint.status, 'TRIAGED');
  assert.equal(retried.data.data.complaint.aiAnalysis.status, 'COMPLETED');

  // Admin overrides AI recommendation -> inserts AiFeedbackLog
  const overridden = await api(
    `/api/complaints/${offlineCreated.data.data.complaint._id}/triage`,
    {
      method: 'PATCH',
      token: adminToken,
      body: {
        category: 'Campus Security',
        priority: 'HIGH',
        departmentCode: 'DEPT_SECURITY',
        overrideReason: 'Located near restricted security access door.',
      },
    }
  );
  assert.equal(overridden.status, 200);
  assert.equal(overridden.data.data.complaint.aiAnalysis.wasOverriddenByHuman, true);

  const logs = await AiFeedbackLog.find({
    complaintId: offlineCreated.data.data.complaint._id,
  }).lean();
  assert.equal(logs.length, 1);
  assert.equal(logs[0].aiSuggestedDepartment, 'DEPT_ELEC_MAINT');
  assert.equal(logs[0].humanSelectedDepartment, 'DEPT_SECURITY');
});
