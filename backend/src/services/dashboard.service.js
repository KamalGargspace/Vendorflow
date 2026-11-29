import { Vendor } from '../models/Vendor.js';
import { WorkflowRun } from '../models/WorkflowRun.js';
import { AuditLog } from '../models/AuditLog.js';

export async function getDashboardStats(userId) {
  const [statusCounts, riskCounts, recentRuns] = await Promise.all([
    Vendor.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Vendor.aggregate([
      { $match: { userId } },
      { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
    ]),
    WorkflowRun.find({ userId })
      .sort({ startedAt: -1 })
      .limit(5)
      .populate('vendorId', 'companyName country status riskLevel')
      .lean(),
  ]);

  const counts = {
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
  };

  for (const row of statusCounts) {
    if (row._id in counts) {
      counts[row._id] = row.count;
      counts.total += row.count;
    }
  }

  const riskDistribution = {
    low: 0,
    medium: 0,
    high: 0,
  };

  for (const row of riskCounts) {
    if (row._id in riskDistribution) {
      riskDistribution[row._id] = row.count;
    }
  }

  return {
    counts,
    statusDistribution: [
      { name: 'Approved', key: 'approved', value: counts.approved },
      { name: 'Pending', key: 'pending', value: counts.pending },
      { name: 'Rejected', key: 'rejected', value: counts.rejected },
    ],
    riskDistribution,
    recentWorkflowRuns: recentRuns.map((run) => ({
      id: run._id.toString(),
      vendorId: run.vendorId?._id ? run.vendorId._id.toString() : run.vendorId.toString(),
      companyName: run.vendorId?.companyName || 'Vendor',
      country: run.vendorId?.country || '',
      status: run.status,
      outputStatus: run.outputSummary?.status || run.vendorId?.status || 'pending',
      startedAt: run.startedAt,
      completedAt: run.completedAt,
    })),
  };
}

export async function getDashboardActivity(userId, limit = 15) {
  const logs = await AuditLog.find({ userId })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('vendorId', 'companyName status')
    .lean();

  return logs.map((log) => ({
    id: log._id.toString(),
    vendorId: log.vendorId?._id ? log.vendorId._id.toString() : log.vendorId?.toString(),
    companyName: log.vendorId?.companyName || 'Vendor',
    vendorStatus: log.vendorId?.status || '',
    action: log.action,
    description: log.description,
    timestamp: log.timestamp,
  }));
}
