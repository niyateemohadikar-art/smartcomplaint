import { AI_ANALYSIS_STATUS, COMPLAINT_STATUS } from '../config/constants.js';
import { AiFeedbackLog, Complaint } from '../models/index.js';

export async function getAnalyticsOverview(_req, res, next) {
  try {
    const [facetResult] = await Complaint.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalComplaints: { $sum: 1 },
                resolvedOrClosed: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          '$status',
                          [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED],
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                openComplaints: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          '$status',
                          [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED],
                        ],
                      },
                      0,
                      1,
                    ],
                  },
                },
                avgResolutionMs: {
                  $avg: {
                    $cond: [
                      { $ne: ['$resolvedAt', null] },
                      { $subtract: ['$resolvedAt', '$createdAt'] },
                      null,
                    ],
                  },
                },
              },
            },
          ],
          byStatus: [
            { $group: { _id: '$status', count: { $sum: 1 } } },
            { $project: { _id: 0, status: '$_id', count: 1 } },
            { $sort: { count: -1 } },
          ],
          byCategory: [
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $project: { _id: 0, category: '$_id', count: 1 } },
            { $sort: { count: -1 } },
          ],
          byZone: [
            { $group: { _id: '$campusZone', count: { $sum: 1 } } },
            { $project: { _id: 0, campusZone: '$_id', count: 1 } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ],
          byDepartment: [
            { $match: { assignedDepartment: { $ne: null } } },
            {
              $group: {
                _id: '$assignedDepartment',
                total: { $sum: 1 },
                open: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          '$status',
                          [COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED],
                        ],
                      },
                      0,
                      1,
                    ],
                  },
                },
              },
            },
            {
              $lookup: {
                from: 'departments',
                localField: '_id',
                foreignField: '_id',
                as: 'dept',
              },
            },
            { $unwind: '$dept' },
            {
              $project: {
                _id: 0,
                departmentCode: '$dept.code',
                departmentName: '$dept.name',
                total: 1,
                open: 1,
              },
            },
            { $sort: { total: -1 } },
          ],
          byDate: [
            {
              $group: {
                _id: {
                  $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
                },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
            { $limit: 14 },
            { $project: { _id: 0, date: '$_id', count: 1 } },
          ],
          aiStats: [
            {
              $match: {
                'aiAnalysis.status': AI_ANALYSIS_STATUS.COMPLETED,
                assignedDepartment: { $ne: null },
              },
            },
            {
              $group: {
                _id: null,
                triagedWithAi: { $sum: 1 },
                overriddenCount: {
                  $sum: { $cond: ['$aiAnalysis.wasOverriddenByHuman', 1, 0] },
                },
              },
            },
          ],
        },
      },
    ]);

    const totals = facetResult?.totals?.[0] || {
      totalComplaints: 0,
      resolvedOrClosed: 0,
      openComplaints: 0,
      avgResolutionMs: null,
    };

    const resolutionRate =
      totals.totalComplaints > 0
        ? Math.round((totals.resolvedOrClosed / totals.totalComplaints) * 100)
        : 0;

    const avgResolutionHours =
      typeof totals.avgResolutionMs === 'number'
        ? Number((totals.avgResolutionMs / (1000 * 60 * 60)).toFixed(1))
        : null;

    const aiStats = facetResult?.aiStats?.[0] || {
      triagedWithAi: 0,
      overriddenCount: 0,
    };

    const overrideLogCount = await AiFeedbackLog.countDocuments();
    const acceptedCount = Math.max(0, aiStats.triagedWithAi - aiStats.overriddenCount);
    const acceptanceRate =
      aiStats.triagedWithAi > 0
        ? Math.round((acceptedCount / aiStats.triagedWithAi) * 100)
        : 100;

    res.json({
      success: true,
      data: {
        kpis: {
          totalComplaints: totals.totalComplaints,
          openComplaints: totals.openComplaints,
          resolvedOrClosed: totals.resolvedOrClosed,
          resolutionRate,
          avgResolutionHours,
        },
        byStatus: facetResult?.byStatus || [],
        byCategory: facetResult?.byCategory || [],
        byZone: facetResult?.byZone || [],
        byDepartment: facetResult?.byDepartment || [],
        byDate: facetResult?.byDate || [],
        aiMetrics: {
          triagedWithAi: aiStats.triagedWithAi,
          acceptedCount,
          overrideCount: Math.max(aiStats.overriddenCount, overrideLogCount),
          acceptanceRate,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAiFeedbackLogs(_req, res, next) {
  try {
    const [logs, totalAnalyzed, overrideCount] = await Promise.all([
      AiFeedbackLog.find()
        .populate('complaintId', 'trackingCode title campusZone status')
        .populate('overriddenBy', 'fullName campusId email')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Complaint.countDocuments({
        'aiAnalysis.status': AI_ANALYSIS_STATUS.COMPLETED,
        assignedDepartment: { $ne: null },
      }),
      AiFeedbackLog.countDocuments(),
    ]);

    const accepted = Math.max(0, totalAnalyzed - overrideCount);
    const acceptanceRate =
      totalAnalyzed > 0 ? Math.round((accepted / totalAnalyzed) * 100) : 100;

    res.json({
      success: true,
      data: {
        logs,
        summary: {
          totalAnalyzed,
          overrideCount,
          acceptanceRate,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
