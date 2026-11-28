import { completeTrips } from './complete-trips';
import { expireBookings } from './expire-bookings';
import { releaseExpiredHolds } from './release-holds';

let timer: NodeJS.Timeout | null = null;
let running = false;

/** تشغيل المهام المستحقة مرة واحدة (يُستدعى من المؤقّت أو يدوياً) */
export async function runDueJobs(): Promise<void> {
  if (running) return;
  running = true;

  try {
    const [holds, bookings, trips] = await Promise.all([
      releaseExpiredHolds(),
      expireBookings(),
      completeTrips(),
    ]);

    if (holds || bookings || trips) {
      console.log(`[jobs] holds=${holds} bookings=${bookings} trips=${trips}`);
    }
  } catch (error) {
    console.error('[jobs] failed', error);
  } finally {
    running = false;
  }
}

/** جدولة المهام كل دقيقة؛ unref حتى لا يمنع الإغلاق في الاختبارات */
export function startJobs(intervalMs = 60_000): void {
  if (timer) return;
  void runDueJobs();
  timer = setInterval(() => void runDueJobs(), intervalMs);
  timer.unref?.();
}

export function stopJobs(): void {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}
