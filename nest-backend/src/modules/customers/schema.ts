import { z } from 'zod';

import { phoneSchema } from '../../common/schemas/common.schema';

export const listCustomersQuerySchema = z.object({
  phone: z.string().trim().optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'الاسم قصير جداً'),
  phone: phoneSchema,
  email: z
    .union([z.string().email('البريد الإلكتروني غير صحيح'), z.literal('')])
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
