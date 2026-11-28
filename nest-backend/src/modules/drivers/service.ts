import { AppError } from '../../common/errors/app-error';
import { parseId } from '../../common/utils/ids';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeDriver } from '../../common/utils/serializers';
import { driversRepository } from './repository';
import type { CreateDriverInput, ListDriversQuery, UpdateDriverInput } from './schema';

export const driversService = {
  async list(query: ListDriversQuery) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.crewType) filter.crewType = query.crewType;
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.q) {
      filter.$or = [
        { fullName: new RegExp(query.q, 'i') },
        { phone: new RegExp(query.q, 'i') },
        { licenseNumber: new RegExp(query.q, 'i') },
      ];
    }

    const [drivers, total] = await Promise.all([
      driversRepository.findMany(filter).skip(pagination.skip).limit(pagination.take),
      driversRepository.count(filter),
    ]);

    return {
      data: drivers.map(serializeDriver),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async create(input: CreateDriverInput) {
    const driver = await driversRepository.create(input);
    return serializeDriver(driver);
  },

  async get(id: string) {
    const driver = await driversRepository.findById(parseId(id, 'عضو الطاقم').toString());
    if (!driver) throw AppError.notFound('عضو الطاقم غير موجود');
    return serializeDriver(driver);
  },

  async update(id: string, input: UpdateDriverInput) {
    parseId(id, 'عضو الطاقم');
    const driver = await driversRepository.updateById(id, input);
    if (!driver) throw AppError.notFound('عضو الطاقم غير موجود');
    return serializeDriver(driver);
  },

  async setStatus(id: string, isActive: boolean) {
    parseId(id, 'عضو الطاقم');
    const driver = await driversRepository.updateById(id, { isActive });
    if (!driver) throw AppError.notFound('عضو الطاقم غير موجود');
    return serializeDriver(driver);
  },
};
