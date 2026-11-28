import rateLimit from 'express-rate-limit';

import { ERROR_STATUS } from '../errors/error-codes';

function limiter(limit: number, windowMs: number) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(ERROR_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'عدد الطلبات كبير، حاول بعد قليل',
          details: [],
        },
      });
    },
  });
}

/** حماية مسارات المصادقة من التخمين */
export const authLimiter = limiter(30, 60_000);

/** حماية مسح التذاكر — حسب Sprint 7 */
export const boardingLimiter = limiter(60, 60_000);

/** حد عام لكل الـ API */
export const apiLimiter = limiter(600, 60_000);
