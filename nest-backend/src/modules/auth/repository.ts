import { User } from '../../models/user.model';
import type { Role } from '../../common/constants/roles';

export const authRepository = {
  findByPhone(phone: string, includePassword = false) {
    const query = User.findOne({ phone });
    return includePassword ? query.select('+password') : query;
  },

  findById(id: string, includePassword = false) {
    const query = User.findById(id);
    return includePassword ? query.select('+password') : query;
  },

  create(input: {
    fullName: string;
    phone: string;
    email?: string;
    password?: string;
    role?: Role;
  }) {
    return User.create(input);
  },

  updateById(
    id: string,
    input: { fullName?: string; phone?: string; email?: string },
  ) {
    return User.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },
};
