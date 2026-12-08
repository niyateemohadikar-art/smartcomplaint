import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { seedDatabase } from '../src/seed.js';
import { Complaint, Department, User, AiFeedbackLog } from '../src/models/index.js';
import {
  CATEGORIES,
  COMPLAINT_STATUS,
  DEFAULT_DEPARTMENTS,
  PRIORITY,
  ROLES,
} from '../src/config/constants.js';

let mongod;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('Phase 1: seedDatabase populates 6 departments and verified role accounts idempotently', async () => {
  const firstRun = await seedDatabase();
  assert.equal(firstRun.departmentsCount, DEFAULT_DEPARTMENTS.length);
  assert.equal(firstRun.usersCount, 9);

  const secondRun = await seedDatabase();
  assert.equal(secondRun.departmentsCount, 6);
  const deptCount = await Department.countDocuments();
  const userCount = await User.countDocuments();
  assert.equal(deptCount, 6);
  assert.equal(userCount, 9);

  const admin = await User.findOne({ email: 'admin@campus.edu' }).select('+passwordHash');
  assert.ok(admin);
  assert.equal(admin.role, ROLES.ADMIN);
  assert.ok(admin.passwordHash.startsWith('$2'));

  const staff = await User.findOne({ email: 'staff.elec@campus.edu' });
  assert.ok(staff);
  assert.equal(staff.role, ROLES.DEPARTMENT_STAFF);
  assert.ok(staff.departmentId);
});

test('Phase 1: User schema enforces departmentId for DEPARTMENT_STAFF', async () => {
  await assert.rejects(
    () =>
      User.create({
        campusId: 'STF999',
        fullName: 'Invalid Staff',
        email: 'invalid.staff@campus.edu',
        passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
        role: ROLES.DEPARTMENT_STAFF,
        departmentId: null,
      }),
    /departmentId is required/
  );
});

test('Phase 1: Complaint and AiFeedbackLog schemas enforce canonical enums and priorityWeight', async () => {
  const complainant = await User.findOne({ email: 'aarav.sharma@campus.edu' });
  const complaint = await Complaint.create({
    trackingCode: 'CMP-2026-00001',
    title: 'Exposed electrical wiring near Block C stairwell',
    description: 'Sparking wire hanging from the ceiling junction box on the 2nd floor landing.',
    campusZone: 'Academic Block C',
    submittedBy: complainant._id,
    status: COMPLAINT_STATUS.SUBMITTED,
    category: CATEGORIES[1],
    priority: PRIORITY.CRITICAL,
    auditLogs: [
      {
        action: 'COMPLAINT_CREATED',
        fromStatus: null,
        toStatus: COMPLAINT_STATUS.SUBMITTED,
        performedBy: complainant._id,
        actorRole: ROLES.COMPLAINANT,
        note: 'Initial submission.',
      },
    ],
  });

  assert.equal(complaint.priorityWeight, 4);
  assert.equal(complaint.aiAnalysis.status, 'PENDING');

  const admin = await User.findOne({ email: 'admin@campus.edu' });
  const feedback = await AiFeedbackLog.create({
    complaintId: complaint._id,
    aiSuggestedCategory: 'Sanitation & Housekeeping',
    humanSelectedCategory: 'Infrastructure & Maintenance',
    aiSuggestedPriority: 'LOW',
    humanSelectedPriority: 'CRITICAL',
    aiSuggestedDepartment: 'DEPT_SANITATION',
    humanSelectedDepartment: 'DEPT_ELEC_MAINT',
    overriddenBy: admin._id,
    reason: 'Electrical hazard requires Electrical & Civil Works.',
  });

  assert.ok(feedback._id);
});
