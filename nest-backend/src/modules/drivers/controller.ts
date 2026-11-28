import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { driversService } from './service';
import type { CreateDriverInput, ListDriversQuery, UpdateDriverInput } from './schema';

export const driversController = {
  async list(req: Request, res: Response) {
    const result = await driversService.list((req.validated?.query ?? {}) as ListDriversQuery);
    sendSuccess(res, result.data, result.meta);
  },

  async create(req: Request, res: Response) {
    const driver = await driversService.create(req.validated?.body as CreateDriverInput);
    await recordAudit({
      ...auditContext(req),
      action: 'DRIVER_CREATED',
      entityType: 'DRIVER',
      entityId: driver.id,
      meta: { fullName: driver.fullName, crewType: driver.crewType },
    });
    sendCreated(res, driver);
  },

  async get(req: Request, res: Response) {
    const driver = await driversService.get(req.params.id as string);
    sendSuccess(res, driver);
  },

  async update(req: Request, res: Response) {
    const driver = await driversService.update(
      req.params.id as string,
      req.validated?.body as UpdateDriverInput,
    );
    await recordAudit({
      ...auditContext(req),
      action: 'DRIVER_UPDATED',
      entityType: 'DRIVER',
      entityId: driver.id,
    });
    sendSuccess(res, driver);
  },

  async setStatus(req: Request, res: Response) {
    const isActive = (req.validated?.body as { isActive: boolean }).isActive;
    const driver = await driversService.setStatus(req.params.id as string, isActive);
    await recordAudit({
      ...auditContext(req),
      action: isActive ? 'DRIVER_ACTIVATED' : 'DRIVER_DEACTIVATED',
      entityType: 'DRIVER',
      entityId: driver.id,
    });
    sendSuccess(res, driver);
  },
};
