import { Schema, model } from 'mongoose';

export interface ICity {
  name: string;
  code: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const citySchema = new Schema<ICity>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const City = model<ICity>('City', citySchema);
