import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';

import { AppError } from '../errors/app-error';

type Source = 'body' | 'query' | 'params';

/**
 * يتحقق من الطلب بمخطط zod ويضع الناتج في req.validated[source].
 * لا نعدّل req.query مباشرة لأن Express 5 يعرضها كـ getter.
 */
export function validate(schema: ZodTypeAny, source: Source = 'body'): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(toValidationError(result.error));
      return;
    }

    req.validated = { ...(req.validated ?? {}), [source]: result.data };
    next();
  };
}

export function toValidationError(error: ZodError): AppError {
  const details = error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));
  return new AppError('VALIDATION_ERROR', 'بيانات غير صحيحة', details);
}
