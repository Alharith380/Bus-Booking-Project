export const TRIP_TYPES = ['SCHEDULED', 'MANUAL'] as const;
export type TripType = (typeof TRIP_TYPES)[number];
