import { Booking } from '../models/booking.model';
import { SeatReservation } from '../models/seat-reservation.model';
import { Trip } from '../models/trip.model';

/** يُنهي الرحلات التي وصل وقتها ويحوّل حجوزاتها المؤكدة إلى COMPLETED */
export async function completeTrips(now: Date = new Date()): Promise<number> {
  const trips = await Trip.find({
    status: 'SCHEDULED',
    arrivalDateTime: { $lte: now },
  });

  for (const trip of trips) {
    trip.status = 'COMPLETED';
    await trip.save();

    await Booking.updateMany(
      { tripId: trip._id, status: 'CONFIRMED' },
      { $set: { status: 'COMPLETED' } },
    );
    await SeatReservation.updateMany(
      { tripId: trip._id, active: true },
      { $set: { active: false } },
    );
  }

  return trips.length;
}
