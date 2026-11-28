import { z } from 'zod';

export const createCitySchema = z.object({
  name: z.string().trim().min(2, 'اسم المدينة قصير'),
  code: z.string().trim().min(1, 'رمز المدينة مطلوب').max(10),
});

export const updateCitySchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    code: z.string().trim().min(1).max(10).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export type CreateCityInput = z.infer<typeof createCitySchema>;
export type UpdateCityInput = z.infer<typeof updateCitySchema>;
