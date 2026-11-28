import { Schema, Types, model } from 'mongoose';

import { TRIP_STATUSES, type TripStatus } from '../common/constants/trip-status';

export interface ITrip {
  routeId: Types.ObjectId;
  busId: Types.ObjectId;
  departureDateTime: Date;
  arrivalDateTime: Date;
  price: number;
  driverId?: Types.ObjectId | null;
  assistantId?: Types.ObjectId | null;
  status: TripStatus;
  scheduleId?: Types.ObjectId | null;
  createdBy?: Types.ObjectId | null;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const tripSchema = new Schema<ITrip>(
  {
    routeId: { type: Schema.Types.ObjectId, ref: 'Route', required: true, index: true },
    busId: { type: Schema.Types.ObjectId, ref: 'Bus', required: true, index: true },
    departureDateTime: { type: Date, required: true, index: true },
    arrivalDateTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', default: null, index: true },
    assistantId: { type: Schema.Types.ObjectId, ref: 'Driver', default: null, index: true },
    status: { type: String, enum: TRIP_STATUSES, default: 'SCHEDULED', index: true },
    scheduleId: { type: Schema.Types.ObjectId, ref: 'Schedule', default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    cancellationReason: { type: String, trim: true },
  },
  { timestamps: true },
);

tripSchema.index({ busId: 1, departureDateTime: 1 });
tripSchema.index(
  { routeId: 1, busId: 1, departureDateTime: 1 },
  { unique: true, partialFilterExpression: { status: { $ne: 'CANCELLED' } } },
);
tripSchema.index({ status: 1, departureDateTime: 1 });
tripSchema.index({ driverId: 1, departureDateTime: 1 });
tripSchema.index({ assistantId: 1, departureDateTime: 1 });

export const Trip = model<ITrip>('Trip', tripSchema);
