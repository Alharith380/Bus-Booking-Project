import type { Role } from '../../common/constants/roles';

export type AuthSession = {
  user: {
    id: string;
    fullName: string;
    phone: string;
    email?: string;
    role: Role;
  };
  token: string;
};
