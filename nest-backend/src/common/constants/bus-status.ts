export const BUS_STATUSES = ['ACTIVE', 'MAINTENANCE', 'INACTIVE'] as const;
export type BusStatus = (typeof BUS_STATUSES)[number];
