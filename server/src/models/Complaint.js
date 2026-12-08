import mongoose from 'mongoose';
import {
  AI_ANALYSIS_STATUS,
  AI_ANALYSIS_STATUS_LIST,
  AUDIT_ACTOR_ROLES,
  CATEGORIES,
  COMPLAINT_STATUS,
  COMPLAINT_STATUS_LIST,
  PRIORITY,
  PRIORITY_LIST,
  PRIORITY_WEIGHT,
} from '../config/constants.js';

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true, trim: true },
    fileUrl: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const aiAnalysisSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: AI_ANALYSIS_STATUS_LIST,
      default: AI_ANALYSIS_STATUS.PENDING,
      required: true,
    },
    suggestedCategory: { type: String, enum: [...CATEGORIES, null], default: null },
    suggestedSubCategory: { type: String, default: null },
    suggestedPriority: { type: String, enum: [...PRIORITY_LIST, null], default: null },
    suggestedDepartmentCode: { type: String, default: null },
    suggestedDepartmentName: { type: String, default: null },
    confidenceScore: { type: Number, min: 0, max: 1, default: null },
    rationale: { type: String, default: null },
    requiresManualReview: { type: Boolean, default: false },
    modelVersion: { type: String, default: null },
    analyzedAt: { type: Date, default: null },
    wasOverriddenByHuman: { type: Boolean, default: false },
    failureReason: { type: String, default: null },
  },
  { _id: false }
);

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    fromStatus: { type: String, enum: [...COMPLAINT_STATUS_LIST, null], default: null },
    toStatus: { type: String, enum: COMPLAINT_STATUS_LIST, required: true },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, enum: AUDIT_ACTOR_ROLES, required: true },
    note: { type: String, default: '', maxlength: 1000 },
    isInternal: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now, required: true },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: 5,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    campusZone: {
      type: String,
      required: [true, 'Campus zone is required'],
      trim: true,
      maxlength: 120,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUS_LIST,
      default: COMPLAINT_STATUS.SUBMITTED,
      required: true,
    },
    category: {
      type: String,
      enum: [...CATEGORIES, null],
      default: null,
    },
    priority: {
      type: String,
      enum: PRIORITY_LIST,
      default: PRIORITY.MEDIUM,
      required: true,
    },
    priorityWeight: {
      type: Number,
      default: PRIORITY_WEIGHT.MEDIUM,
      min: 1,
      max: 4,
    },
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    aiAnalysis: {
      type: aiAnalysisSchema,
      default: () => ({ status: AI_ANALYSIS_STATUS.PENDING }),
    },
    resolutionSummary: {
      type: String,
      default: null,
      maxlength: 2000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    auditLogs: {
      type: [auditLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

complaintSchema.pre('save', function syncPriorityWeight(next) {
  this.priorityWeight = PRIORITY_WEIGHT[this.priority] || PRIORITY_WEIGHT.MEDIUM;
  next();
});

// Recommended operational & analytics indexes (architecture.md §5.5 + optimized aggregations)
complaintSchema.index({ submittedBy: 1, createdAt: -1 });
complaintSchema.index({ assignedDepartment: 1, status: 1, priorityWeight: -1, createdAt: -1 });
complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ 'aiAnalysis.status': 1, status: 1 });
complaintSchema.index({ category: 1, status: 1 });
complaintSchema.index({ campusZone: 1, createdAt: -1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
