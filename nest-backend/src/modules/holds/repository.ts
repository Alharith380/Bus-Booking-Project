import { Hold } from '../../models/hold.model';

export const holdsRepository = {
  findById(id: string) {
    return Hold.findById(id);
  },

  create(input: Record<string, unknown>) {
    return Hold.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return Hold.findByIdAndUpdate(id, input, { new: true });
  },
};
