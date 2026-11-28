import { Schema, model } from 'mongoose';

import { CREW_TYPES, type CrewType } from '../common/constants/crew-type';

export interface IDriver {
  fullName: string;
  phone: string;
  licenseNumber?: string;
  crewType: CrewType;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const driverSchema = new Schema<IDriver>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    licenseNumber: { type: String, trim: true },
    crewType: { type: String, enum: CREW_TYPES, required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const Driver = model<IDriver>('Driver', driverSchema);
