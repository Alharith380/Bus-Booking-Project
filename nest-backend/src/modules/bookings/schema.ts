import { z } from 'zod';

import { BOOKING_STATUSES } from '../../common/constants/booking-status';
import { phoneSchema } from '../../common/schemas/common.schema';

export const passengerSchema = z.object({
  seatId: z.string().min(1, 'معرّف المقعد مطلوب'),
  passengerName: z.string().trim().min(2, 'اسم المسافر قصير جداً').max(120),
  passengerPhone: phoneSchema.optional(),
  passengerDocument: z.string().trim().max(50).optional(),
});

export const createBookingSchema = z
  .object({
    tripId: z.string().min(1, 'الرحلة مطلوبة'),
    holdId: z.string().min(1, 'الاحتجاز مطلوب'),
    customerId: z.string().min(1).optional(),
    passengers: z
      .array(passengerSchema)
      .min(1, 'أضف مسافراً واحداً على الأقل')
      .max(20, 'لا يمكن حجز أكثر من 20 مقعداً في طلب واحد'),
  })
  .refine(
    (value) => new Set(value.passengers.map((passenger) => passenger.seatId)).size === value.passengers.length,
    { message: 'توجد مقاعد مكررة في الطلب', path: ['passengers'] },
  );

export const updateBookingSchema = z
  .object({
    passengers: z
      .array(
        z.object({
          seatId: z.string().min(1),
          passengerName: z.string().trim().min(2).max(120).optional(),
          passengerPhone: phoneSchema.optional(),
          passengerDocument: z.string().trim().max(50).optional(),
        }),
      )
      .min(1, 'أضف مسافراً واحداً على الأقل'),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const listBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  q: z.string().trim().optional(),
  scope: z.enum(['mine', 'all']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().min(1, 'سبب الإلغاء مطلوب').max(500),
  confirm: z.boolean().optional().default(false),
});

export type PassengerInput = z.infer<typeof passengerSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
