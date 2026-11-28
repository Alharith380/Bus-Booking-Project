import type { RequestHandler } from 'express';

import { AppError } from '../errors/app-error';
import type { Role } from '../constants/roles';

/** يتطلب دوراً واحداً على الأقل من الأدوار الممرّرة */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(AppError.unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(AppError.forbidden());
      return;
    }
    next();
  };
}
