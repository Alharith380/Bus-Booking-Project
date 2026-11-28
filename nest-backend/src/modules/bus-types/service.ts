import { AppError } from '../../common/errors/app-error';
import { parseId } from '../../common/utils/ids';
import { serializeBusType } from '../../common/utils/serializers';
import { busTypesRepository } from './repository';
import type { CreateBusTypeInput, UpdateBusTypeInput } from './schema';

export const busTypesService = {
  async list() {
    const types = await busTypesRepository.findMany();
    return types.map(serializeBusType);
  },

  async create(input: CreateBusTypeInput) {
    const duplicate = await busTypesRepository.findByName(input.name);
    if (duplicate) {
      throw AppError.validation('اسم نوع البولمان مستخدم مسبقاً', [
        { field: 'name', message: 'مستخدم مسبقاً' },
      ]);
    }

    const type = await busTypesRepository.create(input);
    return serializeBusType(type);
  },

  async update(id: string, input: UpdateBusTypeInput) {
    parseId(id, 'نوع البولمان');

    if (input.name) {
      const duplicate = await busTypesRepository.findByName(input.name, id);
      if (duplicate) {
        throw AppError.validation('اسم نوع البولمان مستخدم مسبقاً', [
          { field: 'name', message: 'مستخدم مسبقاً' },
        ]);
      }
    }

    const type = await busTypesRepository.updateById(id, input);
    if (!type) throw AppError.notFound('نوع البولمان غير موجود');
    return serializeBusType(type);
  },
};
