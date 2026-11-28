import { Schema, Types, model } from 'mongoose';

export type ReservationType = 'HOLD' | 'BOOKING';

/**
 * قيد فريد على (رحلة، مقعد) للحجوزات والاحتجازات الفعّالة.
 * المنع في قاعدة البيانات نفسها — لا يعتمد على فحص الكود فقط.
 */
export interface ISeatReservation {
  tripId: Types.ObjectId;
  seatId: Types.ObjectId;
  type: ReservationType;
  refId: Types.ObjectId;
  userId?: Types.ObjectId | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reservationSchema = new Schema<ISeatReservation>(
  {
    tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    seatId: { type: Schema.Types.ObjectId, required: true, index: true },
    type: { type: String, enum: ['HOLD', 'BOOKING'], required: true },
    refId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

reservationSchema.index(
  { tripId: 1, seatId: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);

export const SeatReservation = model<ISeatReservation>('SeatReservation', reservationSchema);
