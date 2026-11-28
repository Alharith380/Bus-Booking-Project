import { AuditLog } from '../../models/audit-log.model';

export type AuditInput = {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
};

/**
 * كتابة سجل عملية بشكل غير معطّل للطلب الأساسي.
 * فشل السجل لا يجب أن يُفشل العملية نفسها.
 */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      meta: input.meta,
      ip: input.ip,
      userAgent: input.userAgent,
    });
  } catch (error) {
    console.error('[audit-log] failed to record entry', error);
  }
}

export function auditContext(req: {
  user?: { id: string };
  ip?: string;
  get?: (name: string) => string | undefined;
}) {
  return {
    userId: req.user?.id,
    ip: req.ip,
    userAgent: req.get?.('user-agent'),
  };
}
