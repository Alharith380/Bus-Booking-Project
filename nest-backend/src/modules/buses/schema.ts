import { z } from 'zod';

import { BUS_STATUSES } from '../../common/constants/bus-status';

export const listBusesQuerySchema = z.object({
  status: z.enum(BUS_STATUSES).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createBusSchema = z.object({
  busTypeId: z.string().min(1, 'نوع البولمان مطلوب'),
  seatLayoutId: z.string().min(1, 'مخطط المقاعد مطلوب'),
  plateNumber: z.string().trim().min(2, 'رقم اللوحة قصير').max(30),
  busName: z.string().trim().min(1, 'اسم البولمان مطلوب').max(100),
});

export const updateBusSchema = z
  .object({
    busTypeId: z.string().min(1).optional(),
    seatLayoutId: z.string().min(1).optional(),
    plateNumber: z.string().trim().min(2).max(30).optional(),
    busName: z.string().trim().min(1).max(100).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const busStatusSchema = z.object({
  status: z.enum(BUS_STATUSES),
});

export type CreateBusInput = z.infer<typeof createBusSchema>;
export type UpdateBusInput = z.infer<typeof updateBusSchema>;
export type ListBusesQuery = z.infer<typeof listBusesQuerySchema>;
