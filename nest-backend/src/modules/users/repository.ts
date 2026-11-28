import { User } from '../../models/user.model';
import type { ListUsersQuery } from './schema';

export const usersRepository = {
  buildFilter(query: ListUsersQuery) {
    const filter: Record<string, unknown> = {};

    if (query.role) filter.role = query.role;
    if (typeof query.isActive === 'boolean') filter.isActive = query.isActive;
    if (query.q) {
      filter.$or = [
        { fullName: { $regex: query.q, $options: 'i' } },
        { phone: { $regex: query.q, $options: 'i' } },
      ];
    }

    return filter;
  },

  findById(id: string) {
    return User.findById(id);
  },

  findByPhone(phone: string) {
    return User.findOne({ phone });
  },

  create(input: {
    fullName: string;
    phone: string;
    password: string;
    role: string;
  }) {
    return User.create(input);
  },

  updateById(
    id: string,
    input: { fullName?: string; phone?: string; role?: string },
  ) {
    return User.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },

  setStatus(id: string, isActive: boolean) {
    return User.findByIdAndUpdate(id, { isActive }, { new: true });
  },
};
