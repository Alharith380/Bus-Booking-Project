import type { ColumnPosition, SeatPattern } from '../constants/seat';

export type GeneratedSeat = {
  seatNumber: string;
  rowNumber: number;
  columnPosition: ColumnPosition;
  seatType: 'NORMAL' | 'VIP';
  isActive: boolean;
};

/**
 * أعمدة كل نمط. المقعد لا يكون في الممر، لذلك لا نضع AISLE ضمن الأعمدة الأساسية.
 * 2+2: شباك يسار، داخلي يسار، داخلي يمين، شباك يمين.
 * 2+1: شباك يسار، داخلي يسار، شباك يمين.
 * 1+1: شباك يسار، شباك يمين.
 */
const PATTERN_COLUMNS: Record<SeatPattern, ColumnPosition[]> = {
  '2+2': ['LEFT_WINDOW', 'LEFT_INNER', 'RIGHT_INNER', 'RIGHT_WINDOW'],
  '2+1': ['LEFT_WINDOW', 'LEFT_INNER', 'RIGHT_WINDOW'],
  '1+1': ['LEFT_WINDOW', 'RIGHT_WINDOW'],
};

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * يوزّع المقاعد الإضافية في الصف الأخير على الممر ثم الأعمدة الداخلية.
 * القاعدة النهائية تُثبَّت مع صاحب الشركة؛ هذه القيمة المبدئية تحافظ على
 * تطابق totalSeats مع عدد المقاعد الفعلي.
 */
const EXTRA_COLUMNS: ColumnPosition[] = ['AISLE', 'RIGHT_INNER', 'LEFT_INNER', 'RIGHT_WINDOW'];

/**
 * دالة نقية: تولّد مقاعد مخطط كامل من النمط وعدد الصفوف.
 * الترقيم = رقم الصف + حرف العمود، مثل 1A و2C.
 */
export function generateSeats(
  pattern: SeatPattern,
  rows: number,
  lastRowExtraSeats = 0,
): GeneratedSeat[] {
  if (!Number.isInteger(rows) || rows < 1) {
    throw new Error('rows must be a positive integer');
  }
  if (!Number.isInteger(lastRowExtraSeats) || lastRowExtraSeats < 0) {
    throw new Error('lastRowExtraSeats must be a non-negative integer');
  }
  if (lastRowExtraSeats > EXTRA_COLUMNS.length) {
    throw new Error(`lastRowExtraSeats cannot exceed ${EXTRA_COLUMNS.length}`);
  }

  const baseColumns = PATTERN_COLUMNS[pattern];
  if (!baseColumns) {
    throw new Error(`unsupported seat pattern: ${pattern}`);
  }

  const seats: GeneratedSeat[] = [];

  for (let row = 1; row <= rows; row += 1) {
    const isLastRow = row === rows;
    const columns = isLastRow
      ? [...baseColumns, ...EXTRA_COLUMNS.slice(0, lastRowExtraSeats)]
      : baseColumns;

    columns.forEach((columnPosition, index) => {
      seats.push({
        seatNumber: `${row}${LETTERS[index]}`,
        rowNumber: row,
        columnPosition,
        seatType: 'NORMAL',
        isActive: true,
      });
    });
  }

  return seats;
}

export function totalSeatsFor(pattern: SeatPattern, rows: number, lastRowExtraSeats = 0): number {
  return generateSeats(pattern, rows, lastRowExtraSeats).length;
}
