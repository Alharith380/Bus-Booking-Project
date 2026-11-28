import { Schema, Types, model } from 'mongoose';

import { BOARDING_STATUSES, type BoardingStatus } from '../common/constants/boarding-status';
import { BOOKING_STATUSES, type BookingStatus } from '../common/constants/booking-status';
import { PAYMENT_STATUSES, type PaymentStatus } from '../common/constants/payment-status';

export interface IBookingSeat {
  seatId: Types.ObjectId;
  seatNumber: string;
  passengerName: string;
  passengerPhone?: string;
  passengerDocument?: string;
  seatPrice: number;
  boardingStatus: BoardingStatus;
  boardedAt?: Date | null;
  boardedBy?: Types.ObjectId | null;
}

export interface IBooking {
  bookingReference: string;
  tripId: Types.ObjectId;
  customerId?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  totalPrice: number;
  paidAmount: number;
  refundAmount: number;
  expiresAt?: Date | null;
  stripeCheckoutSessionId?: string | null;
  seats: IBookingSeat[];
  cancellationReason?: string;
  cancelledAt?: Date | null;
  confirmedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSeatSchema = new Schema<IBookingSeat>(
  {
    seatId: { type: Schema.Types.ObjectId, required: true },
    seatNumber: { type: String, required: true },
    passengerName: { type: String, required: true, trim: true },
    passengerPhone: { type: String, trim: true },
    passengerDocument: { type: String, trim: true },
    seatPrice: { type: Number, required: true, min: 0 },
    boardingStatus: { type: String, enum: BOARDING_STATUSES, default: 'NOT_BOARDED' },
    boardedAt: { type: Date, default: null },
    boardedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false },
);

const bookingSchema = new Schema<IBooking>(
  {
    bookingReference: { type: String, required: true, unique: true, index: true },
    tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'PENDING', index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'UNPAID', index: true },
    totalPrice: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    refundAmount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null, index: true },
    stripeCheckoutSessionId: { type: String, default: null },
    seats: { type: [bookingSeatSchema], required: true },
    cancellationReason: { type: String, trim: true },
    cancelledAt: { type: Date, default: null },
    confirmedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ tripId: 1, status: 1 });
bookingSchema.index({ status: 1, expiresAt: 1 });
bookingSchema.index({ createdAt: -1 });

export const Booking = model<IBooking>('Booking', bookingSchema);
