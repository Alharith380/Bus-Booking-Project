import { z } from 'zod';

import { phoneSchema } from '../../common/schemas/common.schema';

const emailField = z
  .union([z.string().email('البريد الإلكتروني غير صحيح'), z.literal('')])
  .optional()
  .transform((value) => (value ? value : undefined));

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'الاسم قصير جداً'),
  phone: phoneSchema,
  email: emailField,
  password: z.string().min(6, 'كلمة السر 6 أحرف على الأقل'),
});

export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'كلمة السر مطلوبة'),
});

export const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(2).optional(),
    phone: phoneSchema.optional(),
    email: emailField,
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'لا يوجد أي حقل للتعديل',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'كلمة السر الحالية مطلوبة'),
  newPassword: z.string().min(6, 'كلمة السر الجديدة 6 أحرف على الأقل'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
