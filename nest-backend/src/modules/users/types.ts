import type { Role } from '../../common/constants/roles';

export type UserDto = {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
};
