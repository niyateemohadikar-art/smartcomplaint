import { Department, User } from '../models/index.js';
import {
  CAMPUS_ZONES,
  CATEGORIES,
  COMPLAINT_STATUS_LIST,
  PRIORITY_LIST,
  ROLES,
} from '../config/constants.js';

export async function listDepartments(_req, res, next) {
  try {
    const departments = await Department.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({
      success: true,
      data: { departments },
    });
  } catch (err) {
    next(err);
  }
}

export async function listDepartmentStaff(req, res, next) {
  try {
    const filter = { role: ROLES.DEPARTMENT_STAFF, isActive: true };
    if (req.query.departmentId) {
      filter.departmentId = req.query.departmentId;
    }

    const staff = await User.find(filter)
      .select('campusId fullName email departmentId')
      .populate('departmentId', 'code name')
      .sort({ fullName: 1 })
      .lean();

    res.json({
      success: true,
      data: { staff },
    });
  } catch (err) {
    next(err);
  }
}

export function getMetaConstants(_req, res) {
  res.json({
    success: true,
    data: {
      categories: CATEGORIES,
      priorities: PRIORITY_LIST,
      statuses: COMPLAINT_STATUS_LIST,
      campusZones: CAMPUS_ZONES,
      roles: Object.values(ROLES),
    },
  });
}
