import type { Request, Response } from 'express';

import { sendCreated, sendSuccess } from '../../common/utils/response';
import { seatLayoutsService } from './service';
import type {
  CreateSeatLayoutInput,
  ListSeatLayoutsQuery,
  UpdateSeatInput,
  UpdateSeatLayoutInput,
} from './schema';

export const seatLayoutsController = {
  async list(req: Request, res: Response) {
    const layouts = await seatLayoutsService.list(
      (req.validated?.query ?? {}) as ListSeatLayoutsQuery,
    );
    sendSuccess(res, layouts);
  },

  async get(req: Request, res: Response) {
    const layout = await seatLayoutsService.get(req.params.id as string);
    sendSuccess(res, layout);
  },

  async create(req: Request, res: Response) {
    const layout = await seatLayoutsService.create(req.validated?.body as CreateSeatLayoutInput);
    sendCreated(res, layout);
  },

  async update(req: Request, res: Response) {
    const layout = await seatLayoutsService.update(
      req.params.id as string,
      req.validated?.body as UpdateSeatLayoutInput,
    );
    sendSuccess(res, layout);
  },

  async updateSeat(req: Request, res: Response) {
    const seat = await seatLayoutsService.updateSeat(
      req.params.id as string,
      req.params.seatId as string,
      req.validated?.body as UpdateSeatInput,
    );
    sendSuccess(res, seat);
  },
};
