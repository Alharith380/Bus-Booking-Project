import { Schema, Types, model } from 'mongoose';

import { PAYMENT_METHODS, type PaymentMethod } from '../common/constants/payment-status';

export type PaymentType = 'PAYMENT' | 'REFUND';

export interface IPayment {
  bookingId: Types.ObjectId;
  amount: number;
  method: PaymentMethod;
  type: PaymentType;
  parentPaymentId?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  reason?: string;
  providerReference?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    method: { type: String, enum: PAYMENT_METHODS, default: 'CASH' },
    type: { type: String, enum: ['PAYMENT', 'REFUND'], default: 'PAYMENT', index: true },
    parentPaymentId: { type: Schema.Types.ObjectId, ref: 'Payment', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reason: { type: String, trim: true },
    providerReference: { type: String, trim: true, default: null, index: true },
  },
  { timestamps: true },
);

paymentSchema.index({ bookingId: 1, createdAt: -1 });
paymentSchema.index(
  { providerReference: 1 },
  { unique: true, partialFilterExpression: { providerReference: { $type: 'string' } } },
);

export const Payment = model<IPayment>('Payment', paymentSchema);
