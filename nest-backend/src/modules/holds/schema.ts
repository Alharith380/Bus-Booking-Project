import { z } from 'zod';

export const createHoldSchema = z
  .object({
    tripId: z.string().min(1, 'الرحلة مطلوبة'),
    seatIds: z
      .array(z.string().min(1))
      .min(1, 'اختر مقعداً واحداً على الأقل')
      .max(20, 'لا يمكن احتجاز أكثر من 20 مقعداً في طلب واحد'),
  })
  .refine((value) => new Set(value.seatIds).size === value.seatIds.length, {
    message: 'توجد مقاعد مكررة في الطلب',
    path: ['seatIds'],
  });

export type CreateHoldInput = z.infer<typeof createHoldSchema>;
