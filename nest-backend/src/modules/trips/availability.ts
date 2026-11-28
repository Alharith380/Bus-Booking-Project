import type { Types } from 'mongoose';

import { SeatReservation } from '../../models/seat-reservation.model';

/** عدد المقاعد المحجوزة/المحتجزة فعلياً لكل رحلة في استعلام واحد */
export async function reservationCounts(
  tripIds: Types.ObjectId[],
): Promise<Map<string, number>> {
  if (tripIds.length === 0) return new Map();

  const rows = await SeatReservation.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { tripId: { $in: tripIds }, active: true } },
    { $group: { _id: '$tripId', count: { $sum: 1 } } },
  ]);

  return new Map(rows.map((row) => [String(row._id), row.count]));
}

export function activeSeats(layout: { totalSeats?: number; seats?: { isActive: boolean }[] }): number {
  if (Array.isArray(layout.seats) && layout.seats.length > 0) {
    return layout.seats.filter((seat) => seat.isActive).length;
  }
  return layout.totalSeats ?? 0;
}
