import { z } from 'zod';

export const createBusTypeSchema = z.object({
  name: z.string().trim().min(2, 'اسم النوع قصير جداً'),
  description: z.string().trim().max(500).optional(),
});

export const updateBusTypeSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    description: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export type CreateBusTypeInput = z.infer<typeof createBusTypeSchema>;
export type UpdateBusTypeInput = z.infer<typeof updateBusTypeSchema>;
