import { Booking } from '../../models/booking.model';
import { Trip } from '../../models/trip.model';

const TRIP_POPULATE = [
  {
    path: 'routeId',
    populate: [
      { path: 'originCityId', select: 'name' },
      { path: 'destinationCityId', select: 'name' },
    ],
  },
  { path: 'busId', select: 'busName plateNumber' },
];

export const boardingRepository = {
  findTrips(from: Date, to: Date) {
    return Trip.find({
      departureDateTime: { $gte: from, $lte: to },
      status: { $ne: 'CANCELLED' },
    })
      .populate(TRIP_POPULATE)
      .sort({ departureDateTime: 1 })
      .lean();
  },

  findTripById(id: string) {
    return Trip.findById(id).populate(TRIP_POPULATE).lean();
  },

  findConfirmedBookings(tripIds: string[]) {
    return Booking.find({ tripId: { $in: tripIds }, status: 'CONFIRMED' })
      .select('tripId bookingReference status seats')
      .lean();
  },

  findConfirmedBookingsForTrip(tripId: string) {
    return Booking.find({ tripId, status: 'CONFIRMED' })
      .select('tripId bookingReference status seats')
      .lean();
  },

  findBookingById(id: string) {
    return Booking.findById(id);
  },

  findBookingByReference(reference: string) {
    return Booking.findOne({ bookingReference: reference.toUpperCase() });
  },
};
