import { Schema, Types, model } from 'mongoose';

import { BUS_STATUSES, type BusStatus } from '../common/constants/bus-status';

export interface IBus {
  busTypeId: Types.ObjectId;
  seatLayoutId: Types.ObjectId;
  plateNumber: string;
  busName: string;
  status: BusStatus;
  createdAt: Date;
  updatedAt: Date;
}

const busSchema = new Schema<IBus>(
  {
    busTypeId: { type: Schema.Types.ObjectId, ref: 'BusType', required: true },
    seatLayoutId: { type: Schema.Types.ObjectId, ref: 'SeatLayout', required: true },
    plateNumber: { type: String, required: true, trim: true, unique: true },
    busName: { type: String, required: true, trim: true },
    status: { type: String, enum: BUS_STATUSES, default: 'ACTIVE', index: true },
  },
  { timestamps: true },
);

export const Bus = model<IBus>('Bus', busSchema);
