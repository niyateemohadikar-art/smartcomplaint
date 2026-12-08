import { Router } from 'express';
import {
  createComplaint,
  getComplaintById,
  listComplaints,
  reopenComplaint,
  retryAiAnalysis,
  triageComplaint,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import { requireRole, verifyToken } from '../middleware/authMiddleware.js';
import { uploadEvidence } from '../middleware/uploadConfig.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(verifyToken);

router.post(
  '/',
  requireRole(ROLES.COMPLAINANT),
  uploadEvidence.array('attachments', 3),
  createComplaint
);
router.get('/', listComplaints);
router.get('/:id', getComplaintById);
router.patch('/:id/triage', requireRole(ROLES.ADMIN), triageComplaint);
router.post('/:id/retry-ai', requireRole(ROLES.ADMIN), retryAiAnalysis);
router.patch(
  '/:id/status',
  requireRole(ROLES.DEPARTMENT_STAFF, ROLES.ADMIN),
  updateComplaintStatus
);
router.post('/:id/reopen', requireRole(ROLES.COMPLAINANT, ROLES.ADMIN), reopenComplaint);

export default router;
