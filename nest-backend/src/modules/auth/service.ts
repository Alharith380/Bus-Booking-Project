import { ROLES } from '../../common/constants/roles';
import { AppError } from '../../common/errors/app-error';
import { comparePassword } from '../../common/utils/password';
import { signToken } from '../../common/utils/jwt';
import { serializeUser } from '../../common/utils/serializers';
import { authRepository } from './repository';
import type { ChangePasswordInput, LoginInput, RegisterInput, UpdateMeInput } from './schema';
import type { AuthSession } from './types';

function session(user: any): AuthSession {
  return {
    user: serializeUser(user),
    token: signToken({ sub: String(user._id), role: user.role }),
  };
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthSession> {
    const existing = await authRepository.findByPhone(input.phone);
    if (existing) {
      throw new AppError('PHONE_EXISTS', 'رقم الهاتف مسجّل مسبقاً');
    }

    const user = await authRepository.create({
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      password: input.password,
      role: ROLES.CUSTOMER,
    });

    return session(user);
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const user = await authRepository.findByPhone(input.phone, true);
    if (!user || !user.password) {
      throw AppError.unauthorized('رقم الهاتف أو كلمة السر غير صحيحة');
    }
    if (!user.isActive) {
      throw AppError.forbidden('الحساب معطّل، راجع الإدارة');
    }

    const matches = await comparePassword(input.password, user.password);
    if (!matches) {
      throw AppError.unauthorized('رقم الهاتف أو كلمة السر غير صحيحة');
    }

    return session(user);
  },

  async me(userId: string) {
    const user = await authRepository.findById(userId);
    if (!user) throw AppError.notFound('المستخدم غير موجود');
    return serializeUser(user);
  },

  async updateMe(userId: string, input: UpdateMeInput) {
    if (input.phone) {
      const existing = await authRepository.findByPhone(input.phone);
      if (existing && String(existing._id) !== userId) {
        throw new AppError('PHONE_EXISTS', 'رقم الهاتف مسجّل مسبقاً');
      }
    }

    const user = await authRepository.updateById(userId, input);
    if (!user) throw AppError.notFound('المستخدم غير موجود');
    return serializeUser(user);
  },

  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await authRepository.findById(userId, true);
    if (!user || !user.password) {
      throw AppError.validation('لا توجد كلمة سر لهذا الحساب');
    }

    const matches = await comparePassword(input.currentPassword, user.password);
    if (!matches) {
      throw AppError.validation('كلمة السر الحالية غير صحيحة', [
        { field: 'currentPassword', message: 'غير صحيحة' },
      ]);
    }

    user.password = input.newPassword;
    await user.save();
  },
};
