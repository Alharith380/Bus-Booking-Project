import { AppError } from '../../common/errors/app-error';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeUser } from '../../common/utils/serializers';
import { User } from '../../models/user.model';
import { usersRepository } from './repository';
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from './schema';

export const usersService = {
  async list(query: ListUsersQuery) {
    const pagination = parsePagination(query);
    const filter = usersRepository.buildFilter(query);

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.take),
      User.countDocuments(filter),
    ]);

    return {
      data: users.map(serializeUser),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async get(id: string) {
    const user = await usersRepository.findById(id);
    if (!user) throw AppError.notFound('المستخدم غير موجود');
    return serializeUser(user);
  },

  async create(input: CreateUserInput) {
    const existing = await usersRepository.findByPhone(input.phone);
    if (existing) throw new AppError('PHONE_EXISTS', 'رقم الهاتف مسجّل مسبقاً');

    const user = await usersRepository.create(input);
    return serializeUser(user);
  },

  async update(id: string, input: UpdateUserInput) {
    if (input.phone) {
      const existing = await usersRepository.findByPhone(input.phone);
      if (existing && String(existing._id) !== id) {
        throw new AppError('PHONE_EXISTS', 'رقم الهاتف مسجّل مسبقاً');
      }
    }

    const user = await usersRepository.updateById(id, input);
    if (!user) throw AppError.notFound('المستخدم غير موجود');
    return serializeUser(user);
  },

  async setStatus(id: string, isActive: boolean) {
    const user = await usersRepository.setStatus(id, isActive);
    if (!user) throw AppError.notFound('المستخدم غير موجود');
    return serializeUser(user);
  },
};
