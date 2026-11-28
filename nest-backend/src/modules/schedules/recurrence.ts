import { eachUtcDay, startOfUtcDay } from '../../common/utils/date';
import type { RecurrenceType } from '../../common/constants/recurrence';

export type RecurrenceRule = {
  type: RecurrenceType;
  daysOfWeek?: number[];
  daysOfMonth?: number[];
};

/** هل يطابق اليوم قاعدة التكرار؟ (UTC) */
export function matchesRecurrence(date: Date, rule: RecurrenceRule): boolean {
  switch (rule.type) {
    case 'DAILY':
      return true;
    case 'WEEKLY':
      return (rule.daysOfWeek ?? []).includes(date.getUTCDay());
    case 'MONTHLY':
      return (rule.daysOfMonth ?? []).includes(date.getUTCDate());
    default:
      return false;
  }
}

/**
 * دالة نقية: تحوّل قاعدة تكرار إلى قائمة أيام (UTC) داخل النطاق المطلوب.
 * النطاق الفعلي = تقاطع [startDate, endDate] مع [from, to].
 */
export function generateOccurrences(
  rule: RecurrenceRule,
  startDate: Date,
  endDate: Date,
  from?: Date,
  to?: Date,
): Date[] {
  const start = startOfUtcDay(startDate);
  const end = startOfUtcDay(endDate);
  const rangeStart = from ? startOfUtcDay(from) : start;
  const rangeEnd = to ? startOfUtcDay(to) : end;

  const first = new Date(Math.max(start.getTime(), rangeStart.getTime()));
  const last = new Date(Math.min(end.getTime(), rangeEnd.getTime()));

  if (first.getTime() > last.getTime()) return [];

  return eachUtcDay(first, last).filter((date) => matchesRecurrence(date, rule));
}
