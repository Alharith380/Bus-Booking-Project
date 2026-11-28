import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../common/utils/response';
import { customersService } from './service';
import type { CreateCustomerInput, ListCustomersQuery } from './schema';

export const customersController = {
  async list(req: Request, res: Response) {
    const result = await customersService.list(req.validated?.query as ListCustomersQuery);
    sendSuccess(res, result.data, result.meta);
  },

  async create(req: Request, res: Response) {
    const customer = await customersService.create(req.validated?.body as CreateCustomerInput);
    sendCreated(res, customer);
  },
};
