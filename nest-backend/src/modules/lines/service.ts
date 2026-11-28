import type { Types } from 'mongoose';

import { AppError } from '../../common/errors/app-error';
import { parseId, parseRefId } from '../../common/utils/ids';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeRoute } from '../../common/utils/serializers';
import { City } from '../../models/city.model';
import { Route } from '../../models/route.model';
import { linesRepository } from './repository';
import type { CreateRouteInput, ListRoutesQuery, UpdateRouteInput } from './schema';

async function assertCityExists(id: Types.ObjectId, field: string): Promise<void> {
  const city = await City.findById(id).lean();
  if (!city) {
    throw AppError.validation('المدينة غير موجودة', [{ field, message: 'معرّف مدينة غير موجود' }]);
  }
}

async function assertNotDuplicate(
  originCityId: Types.ObjectId,
  destinationCityId: Types.ObjectId,
  excludeId?: string,
): Promise<void> {
  const duplicate = await linesRepository.findDuplicate(originCityId, destinationCityId, excludeId);
  if (duplicate) {
    throw AppError.validation('يوجد مسار مطابق بين نفس المدينتين', [
      { field: 'destinationCityId', message: 'مسار مكرر' },
    ]);
  }
}

export const linesService = {
  async list(query: ListRoutesQuery) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.originCityId) filter.originCityId = parseRefId(query.originCityId, 'originCityId');
    if (query.destinationCityId) {
      filter.destinationCityId = parseRefId(query.destinationCityId, 'destinationCityId');
    }

    const [routes, total] = await Promise.all([
      linesRepository.findMany(filter).skip(pagination.skip).limit(pagination.take),
      Route.countDocuments(filter),
    ]);

    return {
      data: routes.map(serializeRoute),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async create(input: CreateRouteInput) {
    const originCityId = parseRefId(input.originCityId, 'originCityId');
    const destinationCityId = parseRefId(input.destinationCityId, 'destinationCityId');

    if (String(originCityId) === String(destinationCityId)) {
      throw AppError.validation('لا يمكن أن تكون المدينتان نفسها', [
        { field: 'destinationCityId', message: 'نفس مدينة الانطلاق' },
      ]);
    }

    await assertCityExists(originCityId, 'originCityId');
    await assertCityExists(destinationCityId, 'destinationCityId');
    await assertNotDuplicate(originCityId, destinationCityId);

    const route = await linesRepository.create({
      originCityId,
      destinationCityId,
      description: input.description,
    });

    const populated = await linesRepository.findById(String(route._id));
    return serializeRoute(populated ?? route);
  },

  async update(id: string, input: UpdateRouteInput) {
    const route = await linesRepository.findById(parseId(id, 'المسار').toString());
    if (!route) throw AppError.notFound('المسار غير موجود');

    const originCityId = input.originCityId
      ? parseRefId(input.originCityId, 'originCityId')
      : (route.originCityId as unknown as Types.ObjectId);
    const destinationCityId = input.destinationCityId
      ? parseRefId(input.destinationCityId, 'destinationCityId')
      : (route.destinationCityId as unknown as Types.ObjectId);

    if (String(originCityId) === String(destinationCityId)) {
      throw AppError.validation('لا يمكن أن تكون المدينتان نفسها', [
        { field: 'destinationCityId', message: 'نفس مدينة الانطلاق' },
      ]);
    }

    if (input.originCityId) await assertCityExists(originCityId, 'originCityId');
    if (input.destinationCityId) await assertCityExists(destinationCityId, 'destinationCityId');

    if (input.originCityId || input.destinationCityId) {
      await assertNotDuplicate(originCityId, destinationCityId, id);
    }

    const updated = await linesRepository.updateById(id, {
      ...(input.originCityId ? { originCityId } : {}),
      ...(input.destinationCityId ? { destinationCityId } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });

    const populated = await linesRepository.findById(id);
    return serializeRoute(populated ?? updated);
  },

  async setStatus(id: string, isActive: boolean) {
    const updated = await linesRepository.updateById(id, { isActive });
    if (!updated) throw AppError.notFound('المسار غير موجود');
    const populated = await linesRepository.findById(id);
    return serializeRoute(populated ?? updated);
  },
};
