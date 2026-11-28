import { z } from 'zod';

import { phoneSchema } from '../../common/schemas/common.schema';

const booleanQuery = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === true || value === 'true'));

export const listUsersQuerySchema = z.object({
  role: z.enum(['CUSTOMER', 'RECEPTIONIST', 'ADMIN', 'SUPERVISOR']).optional(),
  q: z.string().trim().optional(),
  isActive: booleanQuery,
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'الاسم قصير جداً'),
  phone: phoneSchema,
  password: z.string().min(6, 'كلمة السر 6 أحرف على الأقل'),
  role: z.enum(['RECEPTIONIST', 'ADMIN', 'SUPERVISOR']),
});

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(2).optional(),
    phone: phoneSchema.optional(),
    role: z.enum(['RECEPTIONIST', 'ADMIN', 'SUPERVISOR']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const statusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
