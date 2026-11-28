import type { Request, Response } from 'express';

import { sendSuccess } from '../../common/utils/response';
import { notificationsService } from './service';

export const notificationsController = {
  async list(req: Request, res: Response) {
    const unreadOnly = (req.validated?.query as { unread?: boolean } | undefined)?.unread === true;
    const notifications = await notificationsService.list(req.user!.id, unreadOnly);
    sendSuccess(res, notifications);
  },

  async markRead(req: Request, res: Response) {
    const notification = await notificationsService.markRead(req.params.id as string, req.user!.id);
    sendSuccess(res, notification);
  },

  async markAllRead(req: Request, res: Response) {
    const result = await notificationsService.markAllRead(req.user!.id);
    sendSuccess(res, result);
  },
};
