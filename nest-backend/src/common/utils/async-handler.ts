import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** يغلّف معالجات async ويمرّر الأخطاء إلى errorHandler بدل try/catch في كل كنترولر */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
