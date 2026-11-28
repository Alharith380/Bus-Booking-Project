import { ERROR_STATUS, type ErrorCode } from './error-codes';

/**
 * خطأ التطبيق الموحّد. كل الأخطاء المتوقعة تُرمى به حتى يعيد
 * معالج الأخطاء الشكل المتفق عليه في العقد: { success:false, error:{code,message,details} }.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details: unknown[];

  constructor(code: ErrorCode, message: string, details: unknown[] = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = ERROR_STATUS[code];
    this.details = details;
  }

  static badRequest(message = 'طلب غير صحيح', details: unknown[] = []) {
    return new AppError('BAD_REQUEST', message, details);
  }

  static unauthorized(message = 'يجب تسجيل الدخول', details: unknown[] = []) {
    return new AppError('UNAUTHORIZED', message, details);
  }

  static forbidden(message = 'لا تملك صلاحية لهذا الإجراء', details: unknown[] = []) {
    return new AppError('FORBIDDEN', message, details);
  }

  static notFound(message = 'العنصر غير موجود', details: unknown[] = []) {
    return new AppError('NOT_FOUND', message, details);
  }

  static validation(message = 'بيانات غير صحيحة', details: unknown[] = []) {
    return new AppError('VALIDATION_ERROR', message, details);
  }
}
