import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../common/utils/response';
import { busesService } from './service';
import type { CreateBusInput, ListBusesQuery, UpdateBusInput } from './schema';

export const busesController = {
  async list(req: Request, res: Response) {
    const result = await busesService.list((req.validated?.query ?? {}) as ListBusesQuery);
    sendSuccess(res, result.data, result.meta);
  },

  async get(req: Request, res: Response) {
    const bus = await busesService.get(req.params.id as string);
    sendSuccess(res, bus);
  },

  async create(req: Request, res: Response) {
    const bus = await busesService.create(req.validated?.body as CreateBusInput);
    sendCreated(res, bus);
  },

  async update(req: Request, res: Response) {
    const bus = await busesService.update(req.params.id as string, req.validated?.body as UpdateBusInput);
    sendSuccess(res, bus);
  },

  async setStatus(req: Request, res: Response) {
    const bus = await busesService.setStatus(
      req.params.id as string,
      (req.validated?.body as { status: string }).status,
    );
    sendSuccess(res, bus);
  },
};
