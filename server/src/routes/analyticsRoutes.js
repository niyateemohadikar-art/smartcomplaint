import { Router } from 'express';
import {
  getAiFeedbackLogs,
  getAnalyticsOverview,
} from '../controllers/analyticsController.js';
import { requireRole, verifyToken } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/constants.js';

const router = Router();

router.use(verifyToken, requireRole(ROLES.ADMIN));

router.get('/overview', getAnalyticsOverview);
router.get('/ai-feedback', getAiFeedbackLogs);

export default router;
