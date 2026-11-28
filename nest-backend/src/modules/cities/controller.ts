import type { Request, Response } from 'express';

import { ROLES } from '../../common/constants/roles';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { citiesService } from './service';
import type { CreateCityInput, UpdateCityInput } from './schema';

export const citiesController = {
  async list(req: Request, res: Response) {
    const includeInactive = req.user?.role === ROLES.ADMIN;
    const cities = await citiesService.list(includeInactive);
    sendSuccess(res, cities);
  },

  async create(req: Request, res: Response) {
    const city = await citiesService.create(req.validated?.body as CreateCityInput);
    sendCreated(res, city);
  },

  async update(req: Request, res: Response) {
    const city = await citiesService.update(req.params.id as string, req.validated?.body as UpdateCityInput);
    sendSuccess(res, city);
  },
};
