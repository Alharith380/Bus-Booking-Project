import type { Types } from 'mongoose';

import { Route } from '../../models/route.model';

const POPULATE = [
  { path: 'originCityId', select: 'name code isActive' },
  { path: 'destinationCityId', select: 'name code isActive' },
];

export const linesRepository = {
  findMany(filter: Record<string, unknown>) {
    return Route.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 });
  },

  findById(id: string) {
    return Route.findById(id).populate(POPULATE);
  },

  findDuplicate(originCityId: Types.ObjectId, destinationCityId: Types.ObjectId, excludeId?: string) {
    const filter: Record<string, unknown> = { originCityId, destinationCityId };
    if (excludeId) filter._id = { $ne: excludeId };
    return Route.findOne(filter);
  },

  create(input: {
    originCityId: Types.ObjectId;
    destinationCityId: Types.ObjectId;
    description?: string;
  }) {
    return Route.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return Route.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
