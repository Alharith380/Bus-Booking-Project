import { Schema, model } from 'mongoose';

export interface IBusType {
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const busTypeSchema = new Schema<IBusType>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const BusType = model<IBusType>('BusType', busTypeSchema);
