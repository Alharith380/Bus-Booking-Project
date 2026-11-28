import type { Request, Response } from 'express';

import { sendSuccess } from '../../common/utils/response';
import { authService } from './service';
import type { ChangePasswordInput, LoginInput, RegisterInput, UpdateMeInput } from './schema';

export const authController = {
  async register(req: Request, res: Response) {
    const session = await authService.register(req.validated?.body as RegisterInput);
    sendSuccess(res, session, undefined, 201);
  },

  async login(req: Request, res: Response) {
    const session = await authService.login(req.validated?.body as LoginInput);
    sendSuccess(res, session);
  },

  async me(req: Request, res: Response) {
    const user = await authService.me(req.user!.id);
    sendSuccess(res, user);
  },

  async updateMe(req: Request, res: Response) {
    const user = await authService.updateMe(req.user!.id, req.validated?.body as UpdateMeInput);
    sendSuccess(res, user);
  },

  async changePassword(req: Request, res: Response) {
    await authService.changePassword(req.user!.id, req.validated?.body as ChangePasswordInput);
    sendSuccess(res, { changed: true });
  },
};
