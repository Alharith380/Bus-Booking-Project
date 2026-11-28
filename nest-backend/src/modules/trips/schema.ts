import { z } from 'zod';

import { TRIP_STATUSES } from '../../common/constants/trip-status';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'التاريخ يجب أن يكون YYYY-MM-DD');

export const searchTripsQuerySchema = z.object({
  originCityId: z.string().min(1).optional(),
  destinationCityId: z.string().min(1).optional(),
  date: dateOnly.optional(),
});

export const listTripsQuerySchema = z.object({
  status: z.enum(TRIP_STATUSES).optional(),
  date: dateOnly.optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createTripSchema = z.object({
  routeId: z.string().min(1, 'المسار مطلوب'),
  busId: z.string().min(1, 'البولمان مطلوب'),
  departureDateTime: z.string().min(1, 'وقت الانطلاق مطلوب'),
  arrivalDateTime: z.string().min(1, 'وقت الوصول مطلوب'),
  price: z.coerce.number().int('السعر يجب أن يكون رقماً صحيحاً').min(0, 'السعر لا يكون سالباً'),
  driverId: z.string().min(1).optional(),
  assistantId: z.string().min(1).optional(),
});

export const updateTripSchema = z
  .object({
    routeId: z.string().min(1).optional(),
    busId: z.string().min(1).optional(),
    departureDateTime: z.string().min(1).optional(),
    arrivalDateTime: z.string().min(1).optional(),
    price: z.coerce.number().int().min(0).optional(),
    driverId: z.string().min(1).nullable().optional(),
    assistantId: z.string().min(1).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const cancelTripSchema = z.object({
  reason: z.string().trim().min(1, 'سبب الإلغاء مطلوب'),
  confirm: z.boolean().optional().default(false),
});

export type SearchTripsQuery = z.infer<typeof searchTripsQuerySchema>;
export type ListTripsQuery = z.infer<typeof listTripsQuerySchema>;
export type CreateTripInput = z.infer<typeof createTripSchema>;
export type UpdateTripInput = z.infer<typeof updateTripSchema>;
