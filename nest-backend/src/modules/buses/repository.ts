import { Bus } from '../../models/bus.model';

const POPULATE = [
  { path: 'busTypeId', select: 'name description isActive' },
  { path: 'seatLayoutId', select: 'name totalSeats' },
];

export const busesRepository = {
  findMany(filter: Record<string, unknown>) {
    return Bus.find(filter).populate(POPULATE).sort({ createdAt: -1 });
  },

  findById(id: string) {
    return Bus.findById(id).populate(POPULATE);
  },

  findByPlate(plateNumber: string, excludeId?: string) {
    const filter: Record<string, unknown> = { plateNumber };
    if (excludeId) filter._id = { $ne: excludeId };
    return Bus.findOne(filter);
  },

  create(input: Record<string, unknown>) {
    return Bus.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return Bus.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
