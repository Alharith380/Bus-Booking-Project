import { Driver } from '../../models/driver.model';

export const driversRepository = {
  findMany(filter: Record<string, unknown>) {
    return Driver.find(filter).sort({ createdAt: -1 });
  },

  findById(id: string) {
    return Driver.findById(id);
  },

  create(input: Record<string, unknown>) {
    return Driver.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return Driver.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },

  count(filter: Record<string, unknown>) {
    return Driver.countDocuments(filter);
  },
};
