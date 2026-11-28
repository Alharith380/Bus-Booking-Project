import type { Request, Response } from 'express';

import { sendSuccess } from '../../common/utils/response';
import { auditLogsService } from './service';
import type { ListAuditLogsQuery } from './schema';

export const auditLogsController = {
  async list(req: Request, res: Response) {
    const result = await auditLogsService.list(
      (req.validated?.query ?? {}) as ListAuditLogsQuery,
    );
    sendSuccess(res, result.data, result.meta);
  },
};
