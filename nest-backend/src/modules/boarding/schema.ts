import { z } from 'zod';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'التاريخ يجب أن يكون YYYY-MM-DD');

export const listBoardingTripsQuerySchema = z.object({
  date: dateOnly.optional(),
});

const tripIdSchema = z.string().min(1, 'الرحلة مطلوبة');
const bookingIdSchema = z.string().min(1, 'الحجز مطلوب');
const seatIdsSchema = z
  .array(z.string().min(1))
  .min(1, 'اختر مقعداً واحداً على الأقل')
  .refine((value) => new Set(value).size === value.length, {
    message: 'توجد مقاعد مكررة',
    path: ['seatIds'],
  });

export const scanTicketSchema = z
  .object({
    tripId: tripIdSchema,
    qrPayload: z.string().min(1).optional(),
    bookingReference: z.string().trim().min(1).optional(),
  })
  .refine((value) => Boolean(value.qrPayload) !== Boolean(value.bookingReference), {
    message: 'أرسل qrPayload أو bookingReference (واحداً فقط)',
    path: ['qrPayload'],
  });

export const checkInSchema = z.object({
  tripId: tripIdSchema,
  bookingId: bookingIdSchema,
  seatIds: seatIdsSchema,
});

export const undoBoardingSchema = z.object({
  tripId: tripIdSchema,
  bookingId: bookingIdSchema,
  seatIds: seatIdsSchema,
  reason: z.string().trim().min(1, 'سبب التراجع مطلوب').max(500),
});

export type ListBoardingTripsQuery = z.infer<typeof listBoardingTripsQuerySchema>;
export type ScanTicketInput = z.infer<typeof scanTicketSchema>;
export type CheckInInput = z.infer<typeof checkInSchema>;
export type UndoBoardingInput = z.infer<typeof undoBoardingSchema>;
