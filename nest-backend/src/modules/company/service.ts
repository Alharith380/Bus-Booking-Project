import { env } from '../../config/env';

export const companyService = {
  info() {
    return {
      name: env.COMPANY_NAME,
      currency: 'SYP',
      holdMinutes: env.HOLD_MINUTES,
      paymentDeadlineMinutes: env.PAYMENT_DEADLINE_MINUTES,
      refundPolicy: {
        fullRefundHours: 24,
        halfRefundHours: 6,
      },
    };
  },
};
