import { z } from 'zod';

export const stripeConfirmSchema = z.object({
  sessionId: z.string().min(1, 'معرّف جلسة Stripe مطلوب'),
});

export const refundSchema = z.object({
  amount: z.coerce
    .number()
    .int('المبلغ يجب أن يكون رقماً صحيحاً')
    .min(1, 'المبلغ يجب أن يكون أكبر من صفر')
    .optional(),
  reason: z.string().trim().min(1, 'سبب الاسترداد مطلوب').max(500).optional(),
});

export type RefundInput = z.infer<typeof refundSchema>;
export type StripeConfirmInput = z.infer<typeof stripeConfirmSchema>;
