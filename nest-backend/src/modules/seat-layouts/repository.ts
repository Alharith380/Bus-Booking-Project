import { SeatLayout } from '../../models/seat-layout.model';
import type { GeneratedSeat } from '../../common/seat-layout/generator';

export const seatLayoutsRepository = {
  findMany(filter: Record<string, unknown>) {
    return SeatLayout.find(filter).sort({ createdAt: -1 });
  },

  findById(id: string) {
    return SeatLayout.findById(id);
  },

  create(input: {
    busTypeId: string;
    name: string;
    pattern: string;
    rows: number;
    lastRowExtraSeats: number;
    totalSeats: number;
    seats: GeneratedSeat[];
  }) {
    return SeatLayout.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return SeatLayout.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
