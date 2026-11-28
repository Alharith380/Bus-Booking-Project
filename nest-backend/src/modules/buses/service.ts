import type { Types } from 'mongoose';

import { AppError } from '../../common/errors/app-error';
import { parseId, parseRefId } from '../../common/utils/ids';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeBus } from '../../common/utils/serializers';
import { BusType } from '../../models/bus-type.model';
import { SeatLayout } from '../../models/seat-layout.model';
import { Bus } from '../../models/bus.model';
import { busesRepository } from './repository';
import type { CreateBusInput, ListBusesQuery, UpdateBusInput } from './schema';

async function assertRefs(busTypeId: Types.ObjectId, seatLayoutId: Types.ObjectId): Promise<void> {
  const [busType, layout] = await Promise.all([
    BusType.findById(busTypeId).lean(),
    SeatLayout.findById(seatLayoutId).lean(),
  ]);

  if (!busType) {
    throw AppError.validation('نوع البولمان غير موجود', [
      { field: 'busTypeId', message: 'معرّف غير موجود' },
    ]);
  }
  if (!layout) {
    throw AppError.validation('مخطط المقاعد غير موجود', [
      { field: 'seatLayoutId', message: 'معرّف غير موجود' },
    ]);
  }
  if (String(layout.busTypeId) !== String(busTypeId)) {
    throw AppError.validation('مخطط المقاعد لا يتبع نوع البولمان المحدد', [
      { field: 'seatLayoutId', message: 'مخطط غير متوافق مع النوع' },
    ]);
  }
}

async function assertPlateUnique(plateNumber: string, excludeId?: string): Promise<void> {
  const duplicate = await busesRepository.findByPlate(plateNumber, excludeId);
  if (duplicate) {
    throw AppError.validation('رقم اللوحة مستخدم مسبقاً', [
      { field: 'plateNumber', message: 'مستخدم مسبقاً' },
    ]);
  }
}

export const busesService = {
  async list(query: ListBusesQuery) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;

    const [buses, total] = await Promise.all([
      busesRepository.findMany(filter).skip(pagination.skip).limit(pagination.take),
      Bus.countDocuments(filter),
    ]);

    return {
      data: buses.map(serializeBus),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async get(id: string) {
    const bus = await busesRepository.findById(parseId(id, 'البولمان').toString());
    if (!bus) throw AppError.notFound('البولمان غير موجود');
    return serializeBus(bus);
  },

  async create(input: CreateBusInput) {
    const busTypeId = parseRefId(input.busTypeId, 'busTypeId');
    const seatLayoutId = parseRefId(input.seatLayoutId, 'seatLayoutId');

    await assertRefs(busTypeId, seatLayoutId);
    await assertPlateUnique(input.plateNumber);

    const bus = await busesRepository.create({
      busTypeId,
      seatLayoutId,
      plateNumber: input.plateNumber,
      busName: input.busName,
    });

    const populated = await busesRepository.findById(String(bus._id));
    return serializeBus(populated ?? bus);
  },

  async update(id: string, input: UpdateBusInput) {
    const bus = await busesRepository.findById(parseId(id, 'البولمان').toString());
    if (!bus) throw AppError.notFound('البولمان غير موجود');

    const busTypeId = input.busTypeId
      ? parseRefId(input.busTypeId, 'busTypeId')
      : (bus.busTypeId as unknown as Types.ObjectId);
    const seatLayoutId = input.seatLayoutId
      ? parseRefId(input.seatLayoutId, 'seatLayoutId')
      : (bus.seatLayoutId as unknown as Types.ObjectId);

    if (input.busTypeId || input.seatLayoutId) {
      await assertRefs(busTypeId, seatLayoutId);
    }
    if (input.plateNumber) {
      await assertPlateUnique(input.plateNumber, id);
    }

    await busesRepository.updateById(id, {
      ...(input.busTypeId ? { busTypeId } : {}),
      ...(input.seatLayoutId ? { seatLayoutId } : {}),
      ...(input.plateNumber ? { plateNumber: input.plateNumber } : {}),
      ...(input.busName ? { busName: input.busName } : {}),
    });

    const populated = await busesRepository.findById(id);
    return serializeBus(populated);
  },

  async setStatus(id: string, status: string) {
    parseId(id, 'البولمان');
    await busesRepository.updateById(id, { status });
    const populated = await busesRepository.findById(id);
    if (!populated) throw AppError.notFound('البولمان غير موجود');
    return serializeBus(populated);
  },
};
