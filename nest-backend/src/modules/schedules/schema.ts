import { z } from 'zod';

import { RECURRENCE_TYPES } from '../../common/constants/recurrence';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'التاريخ يجب أن يكون YYYY-MM-DD');
const timeOnly = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'الوقت يجب أن يكون HH:mm');

export const recurrenceRuleSchema = z.object({
  type: z.enum(RECURRENCE_TYPES),
  daysOfWeek: z.array(z.coerce.number().int().min(0).max(6)).optional(),
  daysOfMonth: z.array(z.coerce.number().int().min(1).max(31)).optional(),
});

export const createScheduleSchema = z.object({
  routeId: z.string().min(1, 'المسار مطلوب'),
  busId: z.string().min(1, 'البولمان مطلوب'),
  departureTime: timeOnly,
  durationMinutes: z.coerce.number().int().min(1, 'المدة يجب أن تكون دقيقة على الأقل'),
  recurrenceRule: recurrenceRuleSchema,
  startDate: dateOnly,
  endDate: dateOnly,
  price: z.coerce.number().int().min(0),
  driverId: z.string().min(1).optional(),
  assistantId: z.string().min(1).optional(),
});

export const updateScheduleSchema = z
  .object({
    routeId: z.string().min(1).optional(),
    busId: z.string().min(1).optional(),
    departureTime: timeOnly.optional(),
    durationMinutes: z.coerce.number().int().min(1).optional(),
    recurrenceRule: recurrenceRuleSchema.optional(),
    startDate: dateOnly.optional(),
    endDate: dateOnly.optional(),
    price: z.coerce.number().int().min(0).optional(),
    driverId: z.string().min(1).nullable().optional(),
    assistantId: z.string().min(1).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const scheduleStatusSchema = z.object({
  isActive: z.boolean(),
});

export const generateRangeSchema = z
  .object({
    from: dateOnly,
    to: dateOnly,
  })
  .refine((value) => value.from <= value.to, {
    message: 'تاريخ البداية يجب أن يسبق تاريخ النهاية',
    path: ['to'],
  });

export type CreateScheduleInput = z.infer<typeof createScheduleSchema>;
export type UpdateScheduleInput = z.infer<typeof updateScheduleSchema>;
export type GenerateRangeInput = z.infer<typeof generateRangeSchema>;
export type RecurrenceRuleInput = z.infer<typeof recurrenceRuleSchema>;
