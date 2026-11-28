export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  RECEPTIONIST: 'RECEPTIONIST',
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const STAFF_ROLES: Role[] = [ROLES.RECEPTIONIST, ROLES.ADMIN];
export const ADMIN_ONLY: Role[] = [ROLES.ADMIN];
export const BOARDING_ROLES: Role[] = [ROLES.SUPERVISOR, ROLES.ADMIN];
