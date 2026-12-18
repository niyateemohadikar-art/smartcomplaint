import mongoose from 'mongoose';
import { z } from 'zod';
import {
  AI_ANALYSIS_STATUS,
  CATEGORIES,
  COMPLAINT_STATUS,
  PRIORITY,
  PRIORITY_LIST,
  ROLES,
} from '../config/constants.js';
import { AiFeedbackLog, Complaint, Department, User } from '../models/index.js';
import { generateNextTrackingCode } from '../models/Counter.js';
import { AppError } from '../middleware/errorHandler.js';
import { persistEvidence } from '../middleware/uploadConfig.js';
import { validateTransition } from '../services/stateMachineService.js';
import { runAdvisoryTriage } from '../services/aiClientService.js';

const createComplaintSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  campusZone: z.string().trim().min(2, 'Campus zone is required').max(120),
  category: z.enum(CATEGORIES).optional().nullable(),
});

const triageSchema = z.object({
  category: z.enum(CATEGORIES),
  priority: z.enum(PRIORITY_LIST),
  departmentId: z.string().trim().min(1).optional(),
  departmentCode: z.string().trim().min(1).optional(),
  assignedStaffId: z.string().trim().optional().nullable(),
  note: z.string().trim().max(1000).optional(),
  overrideReason: z.string().trim().max(1000).optional(),
  isInternal: z.boolean().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum([
    COMPLAINT_STATUS.IN_PROGRESS,
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.CLOSED,
  ]),
  note: z.string().trim().max(1000).optional(),
  resolutionSummary: z.string().trim().max(2000).optional(),
  isInternal: z.boolean().optional(),
});

const reopenSchema = z.object({
  reason: z.string().trim().min(5, 'Dispute reason must be at least 5 characters').max(1000),
});

export function serializeComplaintForRole(complaintDoc, actorRole) {
  const obj =
    typeof complaintDoc.toJSON === 'function'
      ? complaintDoc.toJSON()
      : { ...complaintDoc };

  if (actorRole === ROLES.COMPLAINANT && Array.isArray(obj.auditLogs)) {
    obj.auditLogs = obj.auditLogs.filter((entry) => !entry.isInternal);
  }

  return obj;
}

async function findComplaintByIdOrTracking(idParam) {
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    return Complaint.findById(idParam);
  }
  return Complaint.findOne({ trackingCode: idParam.toUpperCase() });
}

function populateComplaintQuery(query) {
  return query
    .populate('submittedBy', 'campusId fullName email role')
    .populate('assignedDepartment', 'code name category slaHours')
    .populate('assignedStaff', 'campusId fullName email')
    .populate('auditLogs.performedBy', 'campusId fullName role');
}

function assertReadAuthorization(complaint, user) {
  if (user.role === ROLES.ADMIN) return;

  if (user.role === ROLES.COMPLAINANT) {
    const ownerId = complaint.submittedBy?._id
      ? complaint.submittedBy._id.toString()
      : complaint.submittedBy?.toString();
    if (ownerId !== user.id) {
      throw new AppError('You are not authorized to view this complaint', 403, 'FORBIDDEN_TICKET');
    }
    return;
  }

  if (user.role === ROLES.DEPARTMENT_STAFF) {
    const deptId = complaint.assignedDepartment?._id
      ? complaint.assignedDepartment._id.toString()
      : complaint.assignedDepartment?.toString();
    if (!user.departmentId || deptId !== user.departmentId) {
      throw new AppError(
        'This complaint is not assigned to your department',
        403,
        'FORBIDDEN_DEPARTMENT'
      );
    }
  }
}

export async function createComplaint(req, res, next) {
  try {
    const parsed = createComplaintSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'Invalid complaint submission',
        400,
        'VALIDATION_ERROR',
        parsed.error.issues
      );
    }

    const { title, description, campusZone, category } = parsed.data;
    const files = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];
    const attachments = await Promise.all(files.map(async (file) => ({
      fileName: file.originalname,
      fileUrl: await persistEvidence(file),
      mimeType: file.mimetype,
    })));

    const trackingCode = await generateNextTrackingCode();

    const complaint = await Complaint.create({
      trackingCode,
      title,
      description,
      campusZone,
      attachments,
      submittedBy: req.user.id,
      status: COMPLAINT_STATUS.SUBMITTED,
      category: category || null,
      priority: PRIORITY.MEDIUM,
      aiAnalysis: {
        status: AI_ANALYSIS_STATUS.PENDING,
      },
      auditLogs: [
        {
          action: 'COMPLAINT_CREATED',
          fromStatus: null,
          toStatus: COMPLAINT_STATUS.SUBMITTED,
          performedBy: req.user.id,
          actorRole: req.user.role,
          note: 'Initial submission via complainant portal.',
          isInternal: false,
          timestamp: new Date(),
        },
      ],
    });

    await runAdvisoryTriage(complaint);

    const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
    res.status(201).json({
      success: true,
      data: {
        complaint: serializeComplaintForRole(populated, req.user.role),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listComplaints(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === ROLES.COMPLAINANT) {
      filter.submittedBy = req.user.id;
    } else if (req.user.role === ROLES.DEPARTMENT_STAFF) {
      if (!req.user.departmentId) {
        throw new AppError('Staff account is missing department assignment', 403, 'NO_DEPARTMENT');
      }
      filter.assignedDepartment = req.user.departmentId;
    }

    const { status, priority, category, campusZone, aiStatus, assignedDepartment, search } =
      req.query;

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (campusZone) filter.campusZone = campusZone;
    if (aiStatus) filter['aiAnalysis.status'] = aiStatus;
    if (assignedDepartment && req.user.role === ROLES.ADMIN) {
      filter.assignedDepartment = assignedDepartment;
    }

    if (search && typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ trackingCode: regex }, { title: regex }, { campusZone: regex }];
    }

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const skip = (page - 1) * limit;

    const sortField =
      req.query.sort === 'priority' ? { priorityWeight: -1, createdAt: -1 } : { createdAt: -1 };

    const [items, total] = await Promise.all([
      populateComplaintQuery(
        Complaint.find(filter).sort(sortField).skip(skip).limit(limit)
      ).lean(),
      Complaint.countDocuments(filter),
    ]);

    const complaints = items.map((item) => serializeComplaintForRole(item, req.user.role));

    res.json({
      success: true,
      data: {
        complaints,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getComplaintById(req, res, next) {
  try {
    const baseQuery = mongoose.Types.ObjectId.isValid(req.params.id)
      ? Complaint.findById(req.params.id)
      : Complaint.findOne({ trackingCode: req.params.id.toUpperCase() });

    const complaint = await populateComplaintQuery(baseQuery);
    if (!complaint) {
      throw new AppError('Complaint not found', 404, 'COMPLAINT_NOT_FOUND');
    }

    assertReadAuthorization(complaint, req.user);

    res.json({
      success: true,
      data: {
        complaint: serializeComplaintForRole(complaint, req.user.role),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function triageComplaint(req, res, next) {
  try {
    const parsed = triageSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'Invalid triage payload',
        400,
        'VALIDATION_ERROR',
        parsed.error.issues
      );
    }

    const complaint = await findComplaintByIdOrTracking(req.params.id);
    if (!complaint) {
      throw new AppError('Complaint not found', 404, 'COMPLAINT_NOT_FOUND');
    }

    const transition = validateTransition(
      complaint.status,
      COMPLAINT_STATUS.ASSIGNED,
      req.user.role
    );
    if (!transition.valid) {
      throw new AppError(transition.message, transition.statusCode, transition.code);
    }

    const {
      category,
      priority,
      departmentId,
      departmentCode,
      assignedStaffId,
      note,
      overrideReason,
      isInternal = false,
    } = parsed.data;

    let department = null;
    if (departmentId) {
      department = await Department.findById(departmentId);
    } else if (departmentCode) {
      department = await Department.findOne({ code: departmentCode.toUpperCase() });
    }

    if (!department || !department.isActive) {
      throw new AppError('Target department not found or inactive', 400, 'INVALID_DEPARTMENT');
    }

    let staffMember = null;
    if (assignedStaffId) {
      staffMember = await User.findOne({
        _id: assignedStaffId,
        role: ROLES.DEPARTMENT_STAFF,
        departmentId: department._id,
        isActive: true,
      });
      if (!staffMember) {
        throw new AppError(
          'Assigned staff member must be an active member of the target department',
          400,
          'INVALID_STAFF_ASSIGNMENT'
        );
      }
    }

    const previousStatus = complaint.status;
    complaint.category = category;
    complaint.priority = priority;
    complaint.assignedDepartment = department._id;
    complaint.assignedStaff = staffMember ? staffMember._id : null;
    complaint.status = COMPLAINT_STATUS.ASSIGNED;

    let wasOverridden = false;
    if (complaint.aiAnalysis?.status === AI_ANALYSIS_STATUS.COMPLETED) {
      const catMismatch =
        complaint.aiAnalysis.suggestedCategory &&
        complaint.aiAnalysis.suggestedCategory !== category;
      const prioMismatch =
        complaint.aiAnalysis.suggestedPriority &&
        complaint.aiAnalysis.suggestedPriority !== priority;
      const deptMismatch =
        complaint.aiAnalysis.suggestedDepartmentCode &&
        complaint.aiAnalysis.suggestedDepartmentCode !== department.code;

      wasOverridden = Boolean(catMismatch || prioMismatch || deptMismatch);
      complaint.aiAnalysis.wasOverriddenByHuman = wasOverridden;

      if (wasOverridden) {
        await AiFeedbackLog.create({
          complaintId: complaint._id,
          aiSuggestedCategory: complaint.aiAnalysis.suggestedCategory,
          humanSelectedCategory: category,
          aiSuggestedPriority: complaint.aiAnalysis.suggestedPriority,
          humanSelectedPriority: priority,
          aiSuggestedDepartment: complaint.aiAnalysis.suggestedDepartmentCode,
          humanSelectedDepartment: department.code,
          overriddenBy: req.user.id,
          reason:
            overrideReason ||
            note ||
            `Admin overrode AI suggestion during triage to ${department.code} (${priority}).`,
        });
      }
    }

    const auditNote =
      note ||
      overrideReason ||
      (wasOverridden
        ? `Admin overrode AI recommendation and assigned to ${department.name} (${priority} priority).`
        : `Verified and assigned to ${department.name} (${priority} priority).`);

    complaint.auditLogs.push({
      action: 'DEPARTMENT_ASSIGNED',
      fromStatus: previousStatus,
      toStatus: COMPLAINT_STATUS.ASSIGNED,
      performedBy: req.user.id,
      actorRole: req.user.role,
      note: auditNote,
      isInternal: Boolean(isInternal),
      timestamp: new Date(),
    });

    await complaint.save();

    const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
    res.json({
      success: true,
      data: {
        complaint: serializeComplaintForRole(populated, req.user.role),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateComplaintStatus(req, res, next) {
  try {
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'Invalid status update payload',
        400,
        'VALIDATION_ERROR',
        parsed.error.issues
      );
    }

    const complaint = await findComplaintByIdOrTracking(req.params.id);
    if (!complaint) {
      throw new AppError('Complaint not found', 404, 'COMPLAINT_NOT_FOUND');
    }

    if (req.user.role === ROLES.DEPARTMENT_STAFF) {
      if (
        !req.user.departmentId ||
        complaint.assignedDepartment?.toString() !== req.user.departmentId
      ) {
        throw new AppError(
          'You can only update complaints assigned to your department',
          403,
          'FORBIDDEN_DEPARTMENT'
        );
      }
    }

    const { status: nextStatus, note, resolutionSummary, isInternal = false } = parsed.data;
    const transition = validateTransition(complaint.status, nextStatus, req.user.role);
    if (!transition.valid) {
      throw new AppError(transition.message, transition.statusCode, transition.code);
    }

    if (nextStatus === COMPLAINT_STATUS.RESOLVED) {
      const summary = (resolutionSummary || '').trim();
      if (summary.length < 10) {
        throw new AppError(
          'A detailed resolutionSummary (at least 10 characters) is required to mark a ticket RESOLVED',
          400,
          'RESOLUTION_SUMMARY_REQUIRED'
        );
      }
      complaint.resolutionSummary = summary;
      complaint.resolvedAt = new Date();
    }

    if (nextStatus === COMPLAINT_STATUS.CLOSED) {
      complaint.closedAt = new Date();
    }

    const previousStatus = complaint.status;
    complaint.status = nextStatus;

    if (
      nextStatus === COMPLAINT_STATUS.IN_PROGRESS &&
      req.user.role === ROLES.DEPARTMENT_STAFF &&
      !complaint.assignedStaff
    ) {
      complaint.assignedStaff = req.user.id;
    }

    const defaultNoteMap = {
      [COMPLAINT_STATUS.IN_PROGRESS]: 'Work started by assigned department.',
      [COMPLAINT_STATUS.RESOLVED]: complaint.resolutionSummary,
      [COMPLAINT_STATUS.CLOSED]: 'Resolution verified and ticket closed by administration.',
    };

    complaint.auditLogs.push({
      action: `STATUS_${nextStatus}`,
      fromStatus: previousStatus,
      toStatus: nextStatus,
      performedBy: req.user.id,
      actorRole: req.user.role,
      note: note || defaultNoteMap[nextStatus] || `Status changed to ${nextStatus}.`,
      isInternal: Boolean(isInternal),
      timestamp: new Date(),
    });

    await complaint.save();

    const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
    res.json({
      success: true,
      data: {
        complaint: serializeComplaintForRole(populated, req.user.role),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function reopenComplaint(req, res, next) {
  try {
    const parsed = reopenSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || 'A valid reopen reason is required',
        400,
        'VALIDATION_ERROR'
      );
    }

    const complaint = await findComplaintByIdOrTracking(req.params.id);
    if (!complaint) {
      throw new AppError('Complaint not found', 404, 'COMPLAINT_NOT_FOUND');
    }

    if (
      req.user.role === ROLES.COMPLAINANT &&
      complaint.submittedBy.toString() !== req.user.id
    ) {
      throw new AppError(
        'Only the original complainant or an administrator can reopen this complaint',
        403,
        'FORBIDDEN_TICKET'
      );
    }

    const transition = validateTransition(
      complaint.status,
      COMPLAINT_STATUS.REOPENED,
      req.user.role
    );
    if (!transition.valid) {
      throw new AppError(transition.message, transition.statusCode, transition.code);
    }

    const previousStatus = complaint.status;
    complaint.status = COMPLAINT_STATUS.REOPENED;
    complaint.resolvedAt = null;
    complaint.auditLogs.push({
      action: 'COMPLAINT_REOPENED',
      fromStatus: previousStatus,
      toStatus: COMPLAINT_STATUS.REOPENED,
      performedBy: req.user.id,
      actorRole: req.user.role,
      note: parsed.data.reason,
      isInternal: false,
      timestamp: new Date(),
    });

    await complaint.save();

    const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
    res.json({
      success: true,
      data: {
        complaint: serializeComplaintForRole(populated, req.user.role),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function retryAiAnalysis(req, res, next) {
  try {
    const complaint = await findComplaintByIdOrTracking(req.params.id);
    if (!complaint) {
      throw new AppError('Complaint not found', 404, 'COMPLAINT_NOT_FOUND');
    }

    if (
      ![COMPLAINT_STATUS.SUBMITTED, COMPLAINT_STATUS.TRIAGED].includes(complaint.status)
    ) {
      throw new AppError(
        `Cannot re-run AI triage after ticket has reached ${complaint.status}`,
        400,
        'AI_RETRY_NOT_ALLOWED'
      );
    }

    await runAdvisoryTriage(complaint);

    const populated = await populateComplaintQuery(Complaint.findById(complaint._id));
    res.json({
      success: true,
      data: {
        complaint: serializeComplaintForRole(populated, req.user.role),
      },
    });
  } catch (err) {
    next(err);
  }
}
