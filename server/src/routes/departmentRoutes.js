import { Router } from 'express';
import {
  getMetaConstants,
  listDepartments,
  listDepartmentStaff,
} from '../controllers/departmentController.js';
import { requireRole, verifyToken } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.get('/departments', verifyToken, listDepartments);
router.get('/departments/staff', verifyToken, requireRole(ROLES.ADMIN), listDepartmentStaff);
router.get('/meta/constants', getMetaConstants);

export default router;
