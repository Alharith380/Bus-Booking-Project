import type { SeatPattern } from '../constants/seat';

export type SeatTemplate = {
  name: string;
  busTypeName: string;
  pattern: SeatPattern;
  rows: number;
  lastRowExtraSeats: number;
};

/**
 * القوالب الستة المبدئية. الأرقام النهائية تُثبَّت مع صاحب الشركة
 * قبل Sprint 2 (ملاحظة الخطة)، والـ seed يستخدمها كبيانات انطلاق.
 */
export const SEAT_TEMPLATES: SeatTemplate[] = [
  { name: 'عادي كبير 45', busTypeName: 'عادي كبير', pattern: '2+2', rows: 11, lastRowExtraSeats: 1 },
  { name: 'عادي 40', busTypeName: 'عادي', pattern: '2+2', rows: 10, lastRowExtraSeats: 0 },
  { name: 'عادي 49', busTypeName: 'عادي فاخر', pattern: '2+2', rows: 12, lastRowExtraSeats: 1 },
  { name: 'VIP 30', busTypeName: 'VIP', pattern: '2+1', rows: 10, lastRowExtraSeats: 0 },
  { name: 'VIP 33', busTypeName: 'VIP كبير', pattern: '2+1', rows: 11, lastRowExtraSeats: 0 },
  { name: 'VIP 20', busTypeName: 'VIP صغير', pattern: '1+1', rows: 10, lastRowExtraSeats: 0 },
];
