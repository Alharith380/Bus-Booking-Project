import type { Request, Response } from 'express';

import { sendSuccess } from '../../common/utils/response';
import { companyService } from './service';

export const companyController = {
  async info(_req: Request, res: Response) {
    sendSuccess(res, companyService.info());
  },
};
