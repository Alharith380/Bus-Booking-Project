import { City } from '../../models/city.model';

export const citiesRepository = {
  findMany(includeInactive: boolean) {
    return City.find(includeInactive ? {} : { isActive: true }).sort({ name: 1 });
  },

  findById(id: string) {
    return City.findById(id);
  },

  create(input: { name: string; code: string }) {
    return City.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return City.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
