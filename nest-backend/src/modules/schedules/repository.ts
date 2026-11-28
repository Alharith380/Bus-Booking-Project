import { Schedule } from '../../models/schedule.model';

export const schedulesRepository = {
  findMany() {
    return Schedule.find().sort({ createdAt: -1 });
  },

  findById(id: string) {
    return Schedule.findById(id);
  },

  create(input: Record<string, unknown>) {
    return Schedule.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return Schedule.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
