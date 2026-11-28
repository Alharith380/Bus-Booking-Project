export const BOARDING_STATUSES = ['NOT_BOARDED', 'BOARDED'] as const;
export type BoardingStatus = (typeof BOARDING_STATUSES)[number];
