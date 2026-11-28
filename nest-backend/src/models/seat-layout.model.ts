import { Schema, Types, model } from 'mongoose';

import type { ColumnPosition, SeatPattern, SeatType } from '../common/constants/seat';

export interface ISeat {
  _id: Types.ObjectId;
  seatNumber: string;
  rowNumber: number;
  columnPosition: ColumnPosition;
  seatType: SeatType;
  isActive: boolean;
}

export interface ISeatLayout {
  busTypeId: Types.ObjectId;
  name: string;
  pattern: SeatPattern;
  rows: number;
  lastRowExtraSeats: number;
  totalSeats: number;
  seats: ISeat[];
  createdAt: Date;
  updatedAt: Date;
}

const seatSchema = new Schema<ISeat>(
  {
    seatNumber: { type: String, required: true, trim: true },
    rowNumber: { type: Number, required: true, min: 1 },
    columnPosition: {
      type: String,
      required: true,
      enum: ['LEFT_WINDOW', 'LEFT_INNER', 'AISLE', 'RIGHT_INNER', 'RIGHT_WINDOW'],
    },
    seatType: { type: String, enum: ['NORMAL', 'VIP'], default: 'NORMAL' },
    isActive: { type: Boolean, default: true },
  },
  { _id: true },
);

const seatLayoutSchema = new Schema<ISeatLayout>(
  {
    busTypeId: { type: Schema.Types.ObjectId, ref: 'BusType', required: true, index: true },
    name: { type: String, required: true, trim: true },
    pattern: { type: String, enum: ['2+2', '2+1', '1+1'], required: true },
    rows: { type: Number, required: true, min: 1 },
    lastRowExtraSeats: { type: Number, default: 0, min: 0, max: 4 },
    totalSeats: { type: Number, required: true, min: 1 },
    seats: { type: [seatSchema], default: [] },
  },
  { timestamps: true },
);

export const SeatLayout = model<ISeatLayout>('SeatLayout', seatLayoutSchema);
