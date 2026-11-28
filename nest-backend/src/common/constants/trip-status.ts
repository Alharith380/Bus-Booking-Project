export const TRIP_STATUSES = ['SCHEDULED', 'CANCELLED', 'COMPLETED'] as const;
export type TripStatus = (typeof TRIP_STATUSES)[number];
