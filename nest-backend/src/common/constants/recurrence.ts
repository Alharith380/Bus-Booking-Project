export const RECURRENCE_TYPES = ['DAILY', 'WEEKLY', 'MONTHLY'] as const;
export type RecurrenceType = (typeof RECURRENCE_TYPES)[number];
