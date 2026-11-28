import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../common/utils/response';
import { busTypesService } from './service';
import type { CreateBusTypeInput, UpdateBusTypeInput } from './schema';

export const busTypesController = {
  async list(_req: Request, res: Response) {
    const types = await busTypesService.list();
    sendSuccess(res, types);
  },

  async create(req: Request, res: Response) {
    const type = await busTypesService.create(req.validated?.body as CreateBusTypeInput);
    sendCreated(res, type);
  },

  async update(req: Request, res: Response) {
    const type = await busTypesService.update(
      req.params.id as string,
      req.validated?.body as UpdateBusTypeInput,
    );
    sendSuccess(res, type);
  },
};
