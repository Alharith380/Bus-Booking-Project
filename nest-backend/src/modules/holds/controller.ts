import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../common/utils/response';
import { holdsService } from './service';
import type { CreateHoldInput } from './schema';

export const holdsController = {
  async create(req: Request, res: Response) {
    const hold = await holdsService.create(req.validated?.body as CreateHoldInput, req.user!.id);
    sendCreated(res, hold);
  },

  async release(req: Request, res: Response) {
    const result = await holdsService.release(req.params.holdId as string, req.user!.id, req.user!.role);
    sendSuccess(res, result);
  },
};
