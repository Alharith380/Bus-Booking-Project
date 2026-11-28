import type { Role } from '../constants/roles';

export type AuthUser = {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  role: Role;
};
