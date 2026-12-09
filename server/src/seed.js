import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { getEnvConfig } from './config/env.js';
import { DEFAULT_DEPARTMENTS, ROLES } from './config/constants.js';
import { AiFeedbackLog, Complaint, Department, User } from './models/index.js';

const DEMO_PASSWORD = process.env.SEED_USER_PASSWORD || 'ResolveAI@2026';

export async function seedDatabase() {
  await Promise.all([
    Department.createCollection().catch(() => {}),
    User.createCollection().catch(() => {}),
    Complaint.createCollection().catch(() => {}),
    AiFeedbackLog.createCollection().catch(() => {}),
  ]);

  await Promise.all([
    Department.syncIndexes(),
    User.syncIndexes(),
    Complaint.syncIndexes(),
    AiFeedbackLog.syncIndexes(),
  ]);

  const departmentMap = new Map();

  for (const deptDef of DEFAULT_DEPARTMENTS) {
    const dept = await Department.findOneAndUpdate(
      { code: deptDef.code },
      {
        $set: {
          name: deptDef.name,
          description: deptDef.description,
          category: deptDef.category,
          slaHours: deptDef.slaHours,
          isActive: true,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    departmentMap.set(dept.code, dept);
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const seedUsers = [
    {
      campusId: 'ADM2026001',
      fullName: 'Dr. Meera Krishnan',
      email: 'admin@campus.edu',
      role: ROLES.ADMIN,
      departmentId: null,
    },
    {
      campusId: 'STF2026001',
      fullName: 'Vikram Patel',
      email: 'staff.elec@campus.edu',
      role: ROLES.DEPARTMENT_STAFF,
      departmentId: departmentMap.get('DEPT_ELEC_MAINT')._id,
    },
    {
      campusId: 'STF2026002',
      fullName: 'Ananya Verma',
      email: 'staff.it@campus.edu',
      role: ROLES.DEPARTMENT_STAFF,
      departmentId: departmentMap.get('DEPT_IT_NET')._id,
    },
    {
      campusId: 'STF2026003',
      fullName: 'Rohan Deshmukh',
      email: 'staff.hostel@campus.edu',
      role: ROLES.DEPARTMENT_STAFF,
      departmentId: departmentMap.get('DEPT_HOSTEL_DINING')._id,
    },
    {
      campusId: 'STF2026004',
      fullName: 'Sunita Rao',
      email: 'staff.sanitation@campus.edu',
      role: ROLES.DEPARTMENT_STAFF,
      departmentId: departmentMap.get('DEPT_SANITATION')._id,
    },
    {
      campusId: 'STF2026005',
      fullName: 'Arjun Singh',
      email: 'staff.security@campus.edu',
      role: ROLES.DEPARTMENT_STAFF,
      departmentId: departmentMap.get('DEPT_SECURITY')._id,
    },
    {
      campusId: 'STF2026006',
      fullName: 'Kavita Iyer',
      email: 'staff.acad@campus.edu',
      role: ROLES.DEPARTMENT_STAFF,
      departmentId: departmentMap.get('DEPT_ACAD_ADMIN')._id,
    },
    {
      campusId: 'STU2024089',
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@campus.edu',
      role: ROLES.COMPLAINANT,
      departmentId: null,
    },
    {
      campusId: 'STU2024112',
      fullName: 'Priya Nair',
      email: 'priya.nair@campus.edu',
      role: ROLES.COMPLAINANT,
      departmentId: null,
    },
  ];

  const seededUsers = [];
  for (const userDef of seedUsers) {
    const user = await User.findOneAndUpdate(
      { email: userDef.email },
      {
        $set: {
          campusId: userDef.campusId,
          fullName: userDef.fullName,
          role: userDef.role,
          departmentId: userDef.departmentId,
          passwordHash,
          isActive: true,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    seededUsers.push(user);
  }

  return {
    departmentsCount: departmentMap.size,
    usersCount: seededUsers.length,
    departments: Array.from(departmentMap.values()),
    users: seededUsers,
  };
}

async function main() {
  const env = getEnvConfig({ requireSecrets: false });
  const uri = env.mongoUri || 'mongodb://127.0.0.1:27017/resolveai';
  await connectDatabase(uri);
  const result = await seedDatabase();
  console.log(
    `[ResolveAI Seed] Synced indexes, ${result.departmentsCount} departments, and ${result.usersCount} verified users.`
  );
  await disconnectDatabase();
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  main().catch(async (error) => {
    console.error('[ResolveAI Seed] Failed:', error.message);
    await disconnectDatabase();
    process.exit(1);
  });
}
