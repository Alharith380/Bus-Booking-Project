import { AuditLog } from '../../models/audit-log.model';

export const auditLogsRepository = {
  findMany(filter: Record<string, unknown>) {
    return AuditLog.find(filter)
      .populate({ path: 'userId', select: 'fullName' })
      .sort({ createdAt: -1 });
  },

  count(filter: Record<string, unknown>) {
    return AuditLog.countDocuments(filter);
  },
};
