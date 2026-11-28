import { BusType } from '../../models/bus-type.model';

export const busTypesRepository = {
  findMany() {
    return BusType.find().sort({ name: 1 });
  },

  findById(id: string) {
    return BusType.findById(id);
  },

  findByName(name: string, excludeId?: string) {
    const filter: Record<string, unknown> = { name };
    if (excludeId) filter._id = { $ne: excludeId };
    return BusType.findOne(filter);
  },

  create(input: { name: string; description?: string }) {
    return BusType.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return BusType.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
