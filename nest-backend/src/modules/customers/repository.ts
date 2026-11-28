import { ROLES } from '../../common/constants/roles';
import { User } from '../../models/user.model';
import type { ListCustomersQuery } from './schema';

export const customersRepository = {
  buildFilter(query: ListCustomersQuery) {
    const filter: Record<string, unknown> = { role: ROLES.CUSTOMER };

    if (query.phone) {
      filter.phone = { $regex: query.phone, $options: 'i' };
    }
    if (query.q) {
      filter.$or = [
        { fullName: { $regex: query.q, $options: 'i' } },
        { phone: { $regex: query.q, $options: 'i' } },
      ];
    }
    return filter;
  },

  findByPhone(phone: string) {
    return User.findOne({ phone });
  },

  create(input: { fullName: string; phone: string; email?: string }) {
    return User.create({ ...input, role: ROLES.CUSTOMER });
  },
};
