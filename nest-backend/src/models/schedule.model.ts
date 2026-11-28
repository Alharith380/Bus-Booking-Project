import { Schema, Types, model } from 'mongoose';

import { RECURRENCE_TYPES, type RecurrenceType } from '../common/constants/recurrence';

export interface IRecurrenceRule {
  type: RecurrenceType;
  daysOfWeek?: number[];
  daysOfMonth?: number[];
}

export interface ISchedule {
  routeId: Types.ObjectId;
  busId: Types.ObjectId;
  departureTime: string;
  durationMinutes: number;
  recurrenceRule: IRecurrenceRule;
  startDate: Date;
  endDate: Date;
  price: number;
  driverId?: Types.ObjectId | null;
  assistantId?: Types.ObjectId | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const recurrenceSchema = new Schema<IRecurrenceRule>(
  {
    type: { type: String, enum: RECURRENCE_TYPES, required: true },
    daysOfWeek: [{ type: Number, min: 0, max: 6 }],
    daysOfMonth: [{ type: Number, min: 1, max: 31 }],
  },
  { _id: false },
);

const scheduleSchema = new Schema<ISchedule>(
  {
    routeId: { type: Schema.Types.ObjectId, ref: 'Route', required: true },
    busId: { type: Schema.Types.ObjectId, ref: 'Bus', required: true },
    departureTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    durationMinutes: { type: Number, required: true, min: 1 },
    recurrenceRule: { type: recurrenceSchema, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', default: null },
    assistantId: { type: Schema.Types.ObjectId, ref: 'Driver', default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

scheduleSchema.index({ busId: 1, isActive: 1 });

export const Schedule = model<ISchedule>('Schedule', scheduleSchema);
