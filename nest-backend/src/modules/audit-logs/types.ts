export type AuditLogDto = {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  user?: { id: string; fullName: string };
  meta?: Record<string, unknown>;
  createdAt: string;
};
