import { Schema, Types, model } from 'mongoose';

import { HOLD_STATUSES, type HoldStatus } from '../common/constants/hold-status';

export interface IHold {
  tripId: Types.ObjectId;
  seatIds: Types.ObjectId[];
  userId: Types.ObjectId;
  status: HoldStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const holdSchema = new Schema<IHold>(
  {
    tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    seatIds: { type: [Schema.Types.ObjectId], required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: HOLD_STATUSES, default: 'ACTIVE', index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

holdSchema.index({ status: 1, expiresAt: 1 });

export const Hold = model<IHold>('Hold', holdSchema);
