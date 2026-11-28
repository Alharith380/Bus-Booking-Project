import { z } from 'zod';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'التاريخ يجب أن يكون YYYY-MM-DD');

export const reportRangeSchema = z
  .object({ from: dateOnly, to: dateOnly })
  .refine((value) => value.from <= value.to, {
    message: 'تاريخ البداية يجب أن يسبق تاريخ النهاية',
    path: ['to'],
  });

export const bookingsReportQuerySchema = reportRangeSchema.and(
  z.object({ groupBy: z.enum(['day', 'route', 'employee']).default('day') }),
);

export type ReportRangeInput = z.infer<typeof reportRangeSchema>;
export type BookingsReportQuery = z.infer<typeof bookingsReportQuerySchema>;
