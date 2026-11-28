import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { User } from '../../models/user.model';
import { AppError } from '../errors/app-error';
import { verifyToken } from '../utils/jwt';
import type { AuthUser } from '../types/auth';

async function resolveUser(token: string): Promise<AuthUser> {
  const payload = verifyToken(token);
  const user = await User.findById(payload.sub).lean();
  if (!user) throw AppError.unauthorized('المستخدم غير موجود');
  if (!user.isActive) throw AppError.forbidden('الحساب معطّل');

  return {
    id: String(user._id),
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    role: user.role,
  };
}

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/** حارس إلزامي: يرفض الطلب إن لم يوجد توكن صالح أو كان الحساب معطّلاً */
export const auth: RequestHandler = (req, res, next) => {
  const token = bearerToken(req);
  if (!token) {
    next(AppError.unauthorized());
    return;
  }

  resolveUser(token)
    .then((user) => {
      req.user = user;
      next();
    })
    .catch(next);
};

/** للواجهات العامة: يربط المستخدم إن وُجد توكن صالح، ويتجاهله إن لم يوجد */
export const optionalAuth: RequestHandler = (req, _res: Response, next: NextFunction) => {
  const token = bearerToken(req);
  if (!token) {
    next();
    return;
  }

  resolveUser(token)
    .then((user) => {
      req.user = user;
      next();
    })
    .catch(() => next());
};
