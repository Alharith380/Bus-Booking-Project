import mongoose from 'mongoose';

import { AppError } from '../../common/errors/app-error';
import { parseId, parseRefId } from '../../common/utils/ids';
import { serializeSeat, serializeSeatLayout } from '../../common/utils/serializers';
import { generateSeats } from '../../common/seat-layout/generator';
import { BusType } from '../../models/bus-type.model';
import { seatLayoutsRepository } from './repository';
import type {
  CreateSeatLayoutInput,
  ListSeatLayoutsQuery,
  UpdateSeatInput,
  UpdateSeatLayoutInput,
} from './schema';

export const seatLayoutsService = {
  async list(query: ListSeatLayoutsQuery) {
    const filter: Record<string, unknown> = {};
    if (query.busTypeId) filter.busTypeId = parseRefId(query.busTypeId, 'busTypeId');

    const layouts = await seatLayoutsRepository.findMany(filter);
    return layouts.map((layout) => serializeSeatLayout(layout, false));
  },

  async get(id: string) {
    const layout = await seatLayoutsRepository.findById(parseId(id, 'مخطط المقاعد').toString());
    if (!layout) throw AppError.notFound('مخطط المقاعد غير موجود');
    return serializeSeatLayout(layout, true);
  },

  async create(input: CreateSeatLayoutInput) {
    const busTypeId = parseRefId(input.busTypeId, 'busTypeId');
    const busType = await BusType.findById(busTypeId).lean();
    if (!busType) {
      throw AppError.validation('نوع البولمان غير موجود', [
        { field: 'busTypeId', message: 'معرّف غير موجود' },
      ]);
    }

    let seats;
    try {
      seats = generateSeats(input.pattern, input.rows, input.lastRowExtraSeats ?? 0);
    } catch (error) {
      throw AppError.validation('تعذّر توليد المقاعد', [
        { field: 'pattern', message: (error as Error).message },
      ]);
    }

    const layout = await seatLayoutsRepository.create({
      busTypeId: String(busTypeId),
      name: input.name,
      pattern: input.pattern,
      rows: input.rows,
      lastRowExtraSeats: input.lastRowExtraSeats ?? 0,
      totalSeats: seats.length,
      seats,
    });

    return serializeSeatLayout(layout, true);
  },

  async update(id: string, input: UpdateSeatLayoutInput) {
    parseId(id, 'مخطط المقاعد');
    const layout = await seatLayoutsRepository.updateById(id, input);
    if (!layout) throw AppError.notFound('مخطط المقاعد غير موجود');
    return serializeSeatLayout(layout, true);
  },

  async updateSeat(layoutId: string, seatId: string, input: UpdateSeatInput) {
    parseId(layoutId, 'مخطط المقاعد');
    if (!mongoose.isValidObjectId(seatId)) throw AppError.notFound('المقعد غير موجود');

    const layout = await seatLayoutsRepository.findById(layoutId);
    if (!layout) throw AppError.notFound('مخطط المقاعد غير موجود');

    const seat = (layout.seats as any).id(seatId);
    if (!seat) throw AppError.notFound('المقعد غير موجود');

    if (input.seatType !== undefined) seat.seatType = input.seatType;
    if (input.isActive !== undefined) {
      if (!input.isActive) {
        const activeOthers = layout.seats.filter(
          (item) => String(item._id) !== seatId && item.isActive,
        ).length;
        if (activeOthers === 0) {
          throw AppError.validation('لا يمكن تعطيل كل مقاعد المخطط', [
            { field: 'isActive', message: 'يجب أن يبقى مقعد واحد فعّال على الأقل' },
          ]);
        }
      }
      seat.isActive = input.isActive;
    }

    await layout.save();
    return serializeSeat(seat);
  },
};
