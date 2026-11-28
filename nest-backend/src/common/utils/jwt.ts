import jwt, { type SignOptions } from 'jsonwebtoken';

import { env } from '../../config/env';
import { AppError } from '../errors/app-error';
import type { Role } from '../constants/roles';

export type JwtPayload = {
  sub: string;
  role: Role;
};

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string' || !decoded.sub) {
      throw new Error('invalid payload');
    }
    return { sub: String(decoded.sub), role: (decoded as { role?: Role }).role as Role };
  } catch {
    throw AppError.unauthorized('التوكن غير صالح أو منتهٍ');
  }
}
