export const SEAT_TYPES = ['NORMAL', 'VIP'] as const;
export type SeatType = (typeof SEAT_TYPES)[number];

export const COLUMN_POSITIONS = [
  'LEFT_WINDOW',
  'LEFT_INNER',
  'AISLE',
  'RIGHT_INNER',
  'RIGHT_WINDOW',
] as const;
export type ColumnPosition = (typeof COLUMN_POSITIONS)[number];

export const SEAT_PATTERNS = ['2+2', '2+1', '1+1'] as const;
export type SeatPattern = (typeof SEAT_PATTERNS)[number];

export const SEAT_STATES = ['AVAILABLE', 'HELD', 'BOOKED'] as const;
export type SeatState = (typeof SEAT_STATES)[number];
