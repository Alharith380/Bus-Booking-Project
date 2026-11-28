export const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'PARTIALLY_PAID', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['CASH', 'STRIPE'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
