import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { usersService } from './service';
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from './schema';

export const usersController = {
  async list(req: Request, res: Response) {
    const result = await usersService.list(req.validated?.query as ListUsersQuery);
    sendSuccess(res, result.data, result.meta);
  },

  async get(req: Request, res: Response) {
    const user = await usersService.get(req.params.id as string);
    sendSuccess(res, user);
  },

  async create(req: Request, res: Response) {
    const user = await usersService.create(req.validated?.body as CreateUserInput);
    await recordAudit({
      ...auditContext(req),
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: user.id,
      meta: { role: user.role, phone: user.phone },
    });
    sendCreated(res, user);
  },

  async update(req: Request, res: Response) {
    const user = await usersService.update(req.params.id as string, req.validated?.body as UpdateUserInput);
    await recordAudit({
      ...auditContext(req),
      action: 'USER_UPDATED',
      entityType: 'USER',
      entityId: user.id,
    });
    sendSuccess(res, user);
  },

  async setStatus(req: Request, res: Response) {
    const isActive = (req.validated?.body as { isActive: boolean }).isActive;
    const user = await usersService.setStatus(req.params.id as string, isActive);
    await recordAudit({
      ...auditContext(req),
      action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'USER',
      entityId: user.id,
    });
    sendSuccess(res, user);
  },
};
