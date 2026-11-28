import { endOfUtcDay, formatDateOnly, parseDateOnly } from '../../common/utils/date';
import { Booking } from '../../models/booking.model';
import { Payment } from '../../models/payment.model';
import { Trip } from '../../models/trip.model';
import { reportsRepository } from './repository';
import type { BookingsReportQuery, ReportRangeInput } from './schema';

function range(input: ReportRangeInput) {
  return { from: parseDateOnly(input.from), to: endOfUtcDay(parseDateOnly(input.to)) };
}

async function occupancyRate(from: Date, to: Date): Promise<number> {
  const trips = await Trip.find({
    departureDateTime: { $gte: from, $lte: to },
    status: { $ne: 'CANCELLED' },
  })
    .populate({
      path: 'busId',
      select: 'seatLayoutId',
      populate: { path: 'seatLayoutId', select: 'totalSeats' },
    })
    .lean();

  if (trips.length === 0) return 0;

  const totalSeats = trips.reduce((sum, trip: any) => {
    return sum + (trip.busId?.seatLayoutId?.totalSeats ?? 0);
  }, 0);

  if (totalSeats === 0) return 0;

  const rows = await Booking.aggregate<{ total: number }>([
    {
      $match: {
        tripId: { $in: trips.map((trip) => trip._id) },
        status: { $in: ['CONFIRMED', 'COMPLETED'] },
      },
    },
    { $project: { count: { $size: '$seats' } } },
    { $group: { _id: null, total: { $sum: '$count' } } },
  ]);

  const bookedSeats = rows[0]?.total ?? 0;
  return Math.round((bookedSeats / totalSeats) * 100) / 100;
}

export const reportsService = {
  async summary(input: ReportRangeInput) {
    const { from, to } = range(input);

    const [statusRows, paymentRows, occupancy] = await Promise.all([
      Booking.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: from, $lte: to } } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Payment.aggregate<{ _id: string; total: number }>([
        { $match: { createdAt: { $gte: from, $lte: to } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      occupancyRate(from, to),
    ]);

    const counts = new Map(statusRows.map((row) => [row._id, row.count]));
    const totalBookings = statusRows.reduce((sum, row) => sum + row.count, 0);

    const paid = paymentRows.find((row) => row._id === 'PAYMENT')?.total ?? 0;
    const refunded = paymentRows.find((row) => row._id === 'REFUND')?.total ?? 0;

    return {
      totalBookings,
      confirmed: counts.get('CONFIRMED') ?? 0,
      cancelled: counts.get('CANCELLED') ?? 0,
      expired: counts.get('EXPIRED') ?? 0,
      revenue: paid - refunded,
      occupancyRate: occupancy,
    };
  },

  async bookings(input: BookingsReportQuery) {
    const { from, to } = range(input);
    const bookings = await reportsRepository.bookingsWithTrip(from, to);

    const groups = new Map<string, { key: string; label: string; count: number; revenue: number }>();

    for (const booking of bookings as any[]) {
      let key: string;
      let label: string;

      if (input.groupBy === 'day') {
        key = formatDateOnly(booking.createdAt);
        label = key;
      } else if (input.groupBy === 'route') {
        const route = booking.tripId?.routeId;
        key = route?._id ? String(route._id) : 'unknown';
        label = route?.originCityId?.name
          ? `${route.originCityId.name} → ${route.destinationCityId?.name ?? ''}`.trim()
          : 'غير محدد';
      } else {
        const employee = booking.createdBy;
        key = employee?._id ? String(employee._id) : 'direct';
        label = employee?.fullName ?? 'حجز مباشر';
      }

      const current = groups.get(key) ?? { key, label, count: 0, revenue: 0 };
      current.count += 1;
      current.revenue += Math.max(0, (booking.paidAmount ?? 0) - (booking.refundAmount ?? 0));
      groups.set(key, current);
    }

    const rows = [...groups.values()];
    if (input.groupBy === 'day') rows.sort((a, b) => a.key.localeCompare(b.key));
    else rows.sort((a, b) => b.count - a.count || b.revenue - a.revenue);

    return rows;
  },
};
