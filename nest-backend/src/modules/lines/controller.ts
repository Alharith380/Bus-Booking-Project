import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../common/utils/response';
import { linesService } from './service';
import type { CreateRouteInput, ListRoutesQuery, UpdateRouteInput } from './schema';

export const linesController = {
  async list(req: Request, res: Response) {
    const result = await linesService.list((req.validated?.query ?? {}) as ListRoutesQuery);
    sendSuccess(res, result.data, result.meta);
  },

  async create(req: Request, res: Response) {
    const route = await linesService.create(req.validated?.body as CreateRouteInput);
    sendCreated(res, route);
  },

  async update(req: Request, res: Response) {
    const route = await linesService.update(req.params.id as string, req.validated?.body as UpdateRouteInput);
    sendSuccess(res, route);
  },

  async setStatus(req: Request, res: Response) {
    const route = await linesService.setStatus(
      req.params.id as string,
      (req.validated?.body as { isActive: boolean }).isActive,
    );
    sendSuccess(res, route);
  },
};
