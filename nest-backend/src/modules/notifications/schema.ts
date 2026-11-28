import { z } from 'zod';

export const listNotificationsQuerySchema = z.object({
  unread: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((value) => (value === undefined ? false : value === true || value === 'true')),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
