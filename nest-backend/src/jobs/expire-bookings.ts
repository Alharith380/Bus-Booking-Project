import { emitEvent } from '../common/events/event-bus';
import { Booking } from '../models/booking.model';
import { SeatReservation } from '../models/seat-reservation.model';

/** يُنهي الحجوزات التي انتهت مهلة دفعها ويحرّر مقاعدها */
export async function expireBookings(now: Date = new Date()): Promise<number> {
  const bookings = await Booking.find({
    status: 'PENDING',
    expiresAt: { $lte: now },
  });

  for (const booking of bookings) {
    booking.status = 'EXPIRED';
    booking.expiresAt = null;
    await booking.save();

    await SeatReservation.updateMany(
      { refId: booking._id, type: 'BOOKING', active: true },
      { $set: { active: false } },
    );

    await emitEvent({
      type: 'booking.expired',
      bookingId: String(booking._id),
      bookingReference: booking.bookingReference,
      customerId: booking.customerId ? String(booking.customerId) : undefined,
    });
  }

  return bookings.length;
}
