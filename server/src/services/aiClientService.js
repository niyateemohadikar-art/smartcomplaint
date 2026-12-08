import { z } from 'zod';
import {
  AI_ANALYSIS_STATUS,
  CATEGORIES,
  COMPLAINT_STATUS,
  PRIORITY_LIST,
} from '../config/constants.js';
import { getEnvConfig } from '../config/env.js';
import { validateTransition } from './stateMachineService.js';

const analyzeResponseSchema = z.object({
  complaintId: z.string().min(1),
  classification: z.object({
    category: z.enum(CATEGORIES),
    subCategory: z.string().min(1),
    confidence: z.number().min(0).max(1),
  }),
  priorityEstimation: z.object({
    level: z.enum(PRIORITY_LIST),
    score: z.number().min(0).max(1),
    rationale: z.string().min(1),
  }),
  routingRecommendation: z.object({
    departmentCode: z.string().min(1),
    departmentName: z.string().min(1),
    confidence: z.number().min(0).max(1),
  }),
  requiresManualReview: z.boolean(),
  modelVersion: z.string().min(1),
});

export async function requestAiAnalysis(complaint, options = {}) {
  const env = getEnvConfig({ requireSecrets: false });
  const baseUrl = (options.aiServiceUrl || env.aiServiceUrl).replace(/\/+$/, '');
  const timeoutMs = options.aiTimeoutMs || env.aiTimeoutMs || 2500;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        complaintId: complaint.trackingCode,
        title: complaint.title,
        description: complaint.description,
        campusZone: complaint.campusZone,
        submittedByRole: 'COMPLAINANT',
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        reason: `AI_HTTP_${response.status}`,
      };
    }

    const rawJson = await response.json();
    const parsed = analyzeResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      return {
        ok: false,
        reason: 'AI_INVALID_SCHEMA',
      };
    }

    return {
      ok: true,
      data: parsed.data,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, reason: 'AI_TIMEOUT' };
    }
    return { ok: false, reason: 'AI_UNAVAILABLE' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Invokes advisory AI triage on an already-persisted Complaint document.
 * Never throws; on timeout or microservice failure it records FAILED status
 * while preserving the complaint in SUBMITTED state for manual Admin review.
 */
export async function runAdvisoryTriage(complaint, options = {}) {
  const result = await requestAiAnalysis(complaint, options);

  if (!result.ok) {
    complaint.aiAnalysis = {
      ...(complaint.aiAnalysis?.toObject ? complaint.aiAnalysis.toObject() : complaint.aiAnalysis),
      status: AI_ANALYSIS_STATUS.FAILED,
      analyzedAt: new Date(),
      failureReason: result.reason,
    };

    complaint.auditLogs.push({
      action: 'AI_TRIAGE_FAILED',
      fromStatus: complaint.status,
      toStatus: complaint.status,
      performedBy: null,
      actorRole: 'SYSTEM_AI',
      note: `Automated AI triage unavailable (${result.reason}); queued for manual Admin review.`,
      isInternal: true,
      timestamp: new Date(),
    });

    await complaint.save();
    return complaint;
  }

  const ai = result.data;

  complaint.aiAnalysis = {
    status: AI_ANALYSIS_STATUS.COMPLETED,
    suggestedCategory: ai.classification.category,
    suggestedSubCategory: ai.classification.subCategory,
    suggestedPriority: ai.priorityEstimation.level,
    suggestedDepartmentCode: ai.routingRecommendation.departmentCode,
    suggestedDepartmentName: ai.routingRecommendation.departmentName,
    confidenceScore: ai.classification.confidence,
    rationale: ai.priorityEstimation.rationale,
    requiresManualReview: ai.requiresManualReview,
    modelVersion: ai.modelVersion,
    analyzedAt: new Date(),
    wasOverriddenByHuman: false,
    failureReason: null,
  };

  if (complaint.status === COMPLAINT_STATUS.SUBMITTED) {
    const transition = validateTransition(
      complaint.status,
      COMPLAINT_STATUS.TRIAGED,
      'SYSTEM_AI'
    );
    if (transition.valid) {
      complaint.status = COMPLAINT_STATUS.TRIAGED;
      complaint.auditLogs.push({
        action: 'AI_TRIAGE_COMPLETED',
        fromStatus: COMPLAINT_STATUS.SUBMITTED,
        toStatus: COMPLAINT_STATUS.TRIAGED,
        performedBy: null,
        actorRole: 'SYSTEM_AI',
        note: `AI recommended ${ai.routingRecommendation.departmentName} (${ai.priorityEstimation.level}, ${Math.round(ai.classification.confidence * 100)}% confidence).`,
        isInternal: false,
        timestamp: new Date(),
      });
    }
  } else {
    complaint.auditLogs.push({
      action: 'AI_TRIAGE_RETRIED',
      fromStatus: complaint.status,
      toStatus: complaint.status,
      performedBy: null,
      actorRole: 'SYSTEM_AI',
      note: `AI re-analysis recommended ${ai.routingRecommendation.departmentName} (${ai.priorityEstimation.level}).`,
      isInternal: true,
      timestamp: new Date(),
    });
  }

  await complaint.save();
  return complaint;
}
