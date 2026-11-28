import { z } from 'zod';

export const listRoutesQuerySchema = z.object({
  originCityId: z.string().min(1).optional(),
  destinationCityId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createRouteSchema = z
  .object({
    originCityId: z.string().min(1, 'مدينة الانطلاق مطلوبة'),
    destinationCityId: z.string().min(1, 'مدينة الوصول مطلوبة'),
    description: z.string().trim().max(500).optional(),
  })
  .refine((value) => value.originCityId !== value.destinationCityId, {
    message: 'لا يمكن أن تكون مدينتا الانطلاق والوصول نفس المدينة',
    path: ['destinationCityId'],
  });

export const updateRouteSchema = z
  .object({
    originCityId: z.string().min(1).optional(),
    destinationCityId: z.string().min(1).optional(),
    description: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'لا يوجد أي حقل للتعديل' });

export const routeStatusSchema = z.object({
  isActive: z.boolean(),
});

export type CreateRouteInput = z.infer<typeof createRouteSchema>;
export type UpdateRouteInput = z.infer<typeof updateRouteSchema>;
export type ListRoutesQuery = z.infer<typeof listRoutesQuerySchema>;
