import { z } from 'zod';

import { CREW_TYPES } from '../../common/constants/crew-type';
import { phoneSchema } from '../../common/schemas/common.schema';

const booleanQuery = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === true || value === 'true'));

export const listDriversQuerySchema = z.object({
  q: z.string().trim().optional(),
  crewType: z.enum(CREW_TYPES).optional(),
  isActive: booleanQuery,
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createDriverSchema = z.object({
  fullName: z.string().trim().min(2, 'الاسم قصير جداً').max(120),
  phone: phoneSchema,
  licenseNumber: z.string().trim().max(50).optional(),
  crewType: z.enum(CREW_TYPES),
});

export const updateDriverSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: phoneSchema.optional(),
    licenseNumber: z.string().trim().max(50).optional(),
    crewType: z.enum(CREW_TYPES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const driverStatusSchema = z.object({
  isActive: z.boolean(),
});

export type ListDriversQuery = z.infer<typeof listDriversQuerySchema>;
export type CreateDriverInput = z.infer<typeof createDriverSchema>;
export type UpdateDriverInput = z.infer<typeof updateDriverSchema>;
