import { AppError } from '../../common/errors/app-error';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeUser } from '../../common/utils/serializers';
import { User } from '../../models/user.model';
import { customersRepository } from './repository';
import type { CreateCustomerInput, ListCustomersQuery } from './schema';

export const customersService = {
  async list(query: ListCustomersQuery) {
    const pagination = parsePagination(query);
    const filter = customersRepository.buildFilter(query);

    const [customers, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.take),
      User.countDocuments(filter),
    ]);

    return {
      data: customers.map(serializeUser),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async create(input: CreateCustomerInput) {
    const existing = await customersRepository.findByPhone(input.phone);
    if (existing) throw new AppError('PHONE_EXISTS', 'رقم الهاتف مسجّل مسبقاً');

    const customer = await customersRepository.create(input);
    return serializeUser(customer);
  },
};
