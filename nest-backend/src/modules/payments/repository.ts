import { Payment } from '../../models/payment.model';

export const paymentsRepository = {
  findByBooking(bookingId: string) {
    return Payment.find({ bookingId })
      .populate({ path: 'createdBy', select: 'fullName' })
      .sort({ createdAt: -1 });
  },

  findById(id: string) {
    return Payment.findById(id);
  },

  findByProviderReference(providerReference: string) {
    return Payment.findOne({ providerReference, type: 'PAYMENT' });
  },

  create(input: Record<string, unknown>) {
    return Payment.create(input);
  },

  async totalRefunded(bookingId: string): Promise<number> {
    const rows = await Payment.aggregate<{ total: number }>([
      { $match: { bookingId, type: 'REFUND' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return rows[0]?.total ?? 0;
  },
};
