import { z } from 'zod';

import { SEAT_PATTERNS, SEAT_TYPES } from '../../common/constants/seat';

export const listSeatLayoutsQuerySchema = z.object({
  busTypeId: z.string().min(1).optional(),
});

export const createSeatLayoutSchema = z.object({
  busTypeId: z.string().min(1, 'نوع البولمان مطلوب'),
  name: z.string().trim().min(2, 'اسم المخطط قصير جداً'),
  pattern: z.enum(SEAT_PATTERNS),
  rows: z.coerce.number().int().min(1, 'عدد الصفوف يجب أن يكون 1 على الأقل').max(30),
  lastRowExtraSeats: z.coerce.number().int().min(0).max(4).optional(),
});

export const updateSeatLayoutSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const updateSeatSchema = z
  .object({
    seatType: z.enum(SEAT_TYPES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export type CreateSeatLayoutInput = z.infer<typeof createSeatLayoutSchema>;
export type UpdateSeatLayoutInput = z.infer<typeof updateSeatLayoutSchema>;
export type UpdateSeatInput = z.infer<typeof updateSeatSchema>;
export type ListSeatLayoutsQuery = z.infer<typeof listSeatLayoutsQuerySchema>;
