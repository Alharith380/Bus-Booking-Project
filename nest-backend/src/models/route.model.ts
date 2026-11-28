import { Schema, Types, model } from 'mongoose';

export interface IRoute {
  originCityId: Types.ObjectId;
  destinationCityId: Types.ObjectId;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const routeSchema = new Schema<IRoute>(
  {
    originCityId: { type: Schema.Types.ObjectId, ref: 'City', required: true },
    destinationCityId: { type: Schema.Types.ObjectId, ref: 'City', required: true },
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

routeSchema.index({ originCityId: 1, destinationCityId: 1 }, { unique: true });

export const Route = model<IRoute>('Route', routeSchema);
