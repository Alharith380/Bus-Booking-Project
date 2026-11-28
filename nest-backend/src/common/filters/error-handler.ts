import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Error as MongooseError } from 'mongoose';
import { ZodError } from 'zod';

import { AppError } from '../errors/app-error';
import { ERROR_STATUS } from '../errors/error-codes';
import { toValidationError } from '../pipes/validate';

type MongoDuplicateError = Error & {
  code?: number;
  keyValue?: Record<string, unknown>;
};

function duplicateKeyError(error: MongoDuplicateError): AppError {
  const keys = Object.keys(error.keyValue ?? {});
  if (keys.includes('phone')) {
    return new AppError('PHONE_EXISTS', 'رقم الهاتف مسجّل مسبقاً');
  }
  if (keys.includes('bookingReference')) {
    return AppError.badRequest('تعذّر توليد رقم حجز فريد، أعد المحاولة');
  }
  return AppError.validation('قيمة مكررة', keys.map((field) => ({ field, message: 'مستخدمة مسبقاً' })));
}

/** معالج الأخطاء الوحيد — يعيد الشكل المتفق عليه في العقد */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
    return;
  }

  if (err instanceof ZodError) {
    const validation = toValidationError(err);
    res.status(validation.statusCode).json({
      success: false,
      error: { code: validation.code, message: validation.message, details: validation.details },
    });
    return;
  }

  if (err instanceof MongooseError.ValidationError) {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    res.status(ERROR_STATUS.VALIDATION_ERROR).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'بيانات غير صحيحة', details },
    });
    return;
  }

  if ((err as MongoDuplicateError).code === 11000) {
    const duplicate = duplicateKeyError(err as MongoDuplicateError);
    res.status(duplicate.statusCode).json({
      success: false,
      error: { code: duplicate.code, message: duplicate.message, details: duplicate.details },
    });
    return;
  }

  if (err instanceof MongooseError.CastError) {
    res.status(ERROR_STATUS.VALIDATION_ERROR).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'معرّف غير صالح', details: [{ field: err.path }] },
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(ERROR_STATUS.BAD_REQUEST).json({
      success: false,
      error: { code: 'BAD_REQUEST', message: 'صيغة JSON غير صحيحة', details: [] },
    });
    return;
  }

  console.error('[unhandled error]', err);
  res.status(ERROR_STATUS.INTERNAL_ERROR).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'خطأ داخلي في الخادم', details: [] },
  });
};

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(ERROR_STATUS.NOT_FOUND).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'المسار غير موجود', details: [] },
  });
};
