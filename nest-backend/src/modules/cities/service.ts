import { AppError } from '../../common/errors/app-error';
import { serializeCity } from '../../common/utils/serializers';
import { citiesRepository } from './repository';
import type { CreateCityInput, UpdateCityInput } from './schema';

export const citiesService = {
  async list(includeInactive: boolean) {
    const cities = await citiesRepository.findMany(includeInactive);
    return cities.map(serializeCity);
  },

  async create(input: CreateCityInput) {
    const city = await citiesRepository.create(input);
    return serializeCity(city);
  },

  async update(id: string, input: UpdateCityInput) {
    const city = await citiesRepository.updateById(id, input);
    if (!city) throw AppError.notFound('المدينة غير موجودة');
    return serializeCity(city);
  },
};
