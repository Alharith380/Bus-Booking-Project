import { endOfUtcDay, parseDateOnly } from '../../common/utils/date';
import { parseRefId } from '../../common/utils/ids';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeAuditLog } from '../../common/utils/serializers';
import { auditLogsRepository } from './repository';
import type { ListAuditLogsQuery } from './schema';

export const auditLogsService = {
  async list(query: ListAuditLogsQuery) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.userId) filter.userId = parseRefId(query.userId, 'userId');
    if (query.entityType) filter.entityType = query.entityType;
    if (query.action) filter.action = query.action;

    if (query.from || query.to) {
      const range: Record<string, Date> = {};
      if (query.from) range.$gte = parseDateOnly(query.from);
      if (query.to) range.$lte = endOfUtcDay(parseDateOnly(query.to));
      filter.createdAt = range;
    }

    const [logs, total] = await Promise.all([
      auditLogsRepository
        .findMany(filter)
        .skip(pagination.skip)
        .limit(pagination.take),
      auditLogsRepository.count(filter),
    ]);

    return {
      data: logs.map(serializeAuditLog),
      meta: buildPaginationMeta(pagination, total),
    };
  },
};
