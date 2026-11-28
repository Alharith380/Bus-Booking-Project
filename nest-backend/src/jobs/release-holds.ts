import { Hold } from '../models/hold.model';
import { SeatReservation } from '../models/seat-reservation.model';

/** يحرّر الاحتجازات المنتهية ويعيد المقاعد إلى حالة متاحة */
export async function releaseExpiredHolds(now: Date = new Date()): Promise<number> {
  const holds = await Hold.find({ status: 'ACTIVE', expiresAt: { $lte: now } })
    .select('_id')
    .lean();

  if (holds.length === 0) return 0;

  const ids = holds.map((hold) => hold._id);
  await Hold.updateMany({ _id: { $in: ids } }, { $set: { status: 'EXPIRED' } });
  await SeatReservation.updateMany(
    { refId: { $in: ids }, type: 'HOLD', active: true },
    { $set: { active: false } },
  );

  return ids.length;
}
