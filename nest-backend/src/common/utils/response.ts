import type { Response } from 'express';

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
};

/** الشكل الوحيد للاستجابة الناجحة حسب العقد */
export function sendSuccess<T>(res: Response, data: T, meta?: PageMeta, statusCode = 200): void {
  const body: { success: true; data: T; meta?: PageMeta } = { success: true, data };
  if (meta) body.meta = meta;
  res.status(statusCode).json(body);
}

export function sendCreated<T>(res: Response, data: T): void {
  sendSuccess(res, data, undefined, 201);
}

export function sendNoContent(res: Response): void {
  res.status(204).send();
}
