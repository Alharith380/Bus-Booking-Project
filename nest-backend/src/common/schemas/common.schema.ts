import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export type PaginationQueryInput = z.infer<typeof paginationQuerySchema>;

export const dateRangeQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const phoneSchema = z
  .string()
  .trim()
  .min(6, 'رقم الهاتف قصير')
  .max(20, 'رقم الهاتف طويل')
  .regex(/^[0-9+\-\s]+$/, 'رقم الهاتف غير صالح');
