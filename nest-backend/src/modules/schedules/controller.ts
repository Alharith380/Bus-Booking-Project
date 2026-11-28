import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { schedulesService } from './service';
import type { CreateScheduleInput, GenerateRangeInput, UpdateScheduleInput } from './schema';

export const schedulesController = {
  async list(_req: Request, res: Response) {
    const schedules = await schedulesService.list();
    sendSuccess(res, schedules);
  },

  async get(req: Request, res: Response) {
    const schedule = await schedulesService.get(req.params.id as string);
    sendSuccess(res, schedule);
  },

  async create(req: Request, res: Response) {
    const schedule = await schedulesService.create(
      req.validated?.body as CreateScheduleInput,
    );
    await recordAudit({
      ...auditContext(req),
      action: 'SCHEDULE_CREATED',
      entityType: 'SCHEDULE',
      entityId: schedule.id,
    });
    sendCreated(res, schedule);
  },

  async update(req: Request, res: Response) {
    const schedule = await schedulesService.update(
      req.params.id as string,
      req.validated?.body as UpdateScheduleInput,
    );
    await recordAudit({
      ...auditContext(req),
      action: 'SCHEDULE_UPDATED',
      entityType: 'SCHEDULE',
      entityId: req.params.id as string,
    });
    sendSuccess(res, schedule);
  },

  async setStatus(req: Request, res: Response) {
    const isActive = (req.validated?.body as { isActive: boolean }).isActive;
    const schedule = await schedulesService.setStatus(req.params.id as string, isActive);
    await recordAudit({
      ...auditContext(req),
      action: isActive ? 'SCHEDULE_ACTIVATED' : 'SCHEDULE_DEACTIVATED',
      entityType: 'SCHEDULE',
      entityId: req.params.id as string,
    });
    sendSuccess(res, schedule);
  },

  async preview(req: Request, res: Response) {
    const result = await schedulesService.preview(
      req.params.id as string,
      req.validated?.body as GenerateRangeInput,
    );
    sendSuccess(res, result);
  },

  async generate(req: Request, res: Response) {
    const result = await schedulesService.generate(
      req.params.id as string,
      req.validated?.body as GenerateRangeInput,
      req.user!.id,
    );
    await recordAudit({
      ...auditContext(req),
      action: 'SCHEDULE_GENERATED',
      entityType: 'SCHEDULE',
      entityId: req.params.id as string,
      meta: result as Record<string, unknown>,
    });
    sendSuccess(res, result);
  },
};
