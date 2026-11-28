/** أدوات التاريخ — كل التواريخ UTC حسب العقد */

export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function endOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
}

export function dayRange(dateStr: string): { from: Date; to: Date } {
  const base = parseDateOnly(dateStr);
  return { from: startOfUtcDay(base), to: endOfUtcDay(base) };
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** يدمج تاريخ YYYY-MM-DD مع وقت HH:mm في UTC */
export function combineDateAndTime(dateStr: string, time: string): Date {
  return new Date(`${dateStr}T${time}:00.000Z`);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function isFuture(date: Date): boolean {
  return date.getTime() > Date.now();
}

export function hoursUntil(date: Date): number {
  return (date.getTime() - Date.now()) / 3_600_000;
}

export function eachUtcDay(from: Date, to: Date): Date[] {
  const days: Date[] = [];
  const cursor = startOfUtcDay(from);
  const end = startOfUtcDay(to);
  while (cursor.getTime() <= end.getTime()) {
    days.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}
