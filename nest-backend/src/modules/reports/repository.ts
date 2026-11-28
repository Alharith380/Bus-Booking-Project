import { Booking } from '../../models/booking.model';

const ROUTE_POPULATE = {
  path: 'tripId',
  populate: {
    path: 'routeId',
    populate: [
      { path: 'originCityId', select: 'name' },
      { path: 'destinationCityId', select: 'name' },
    ],
  },
};

export const reportsRepository = {
  bookingsWithTrip(from: Date, to: Date) {
    return Booking.find({ createdAt: { $gte: from, $lte: to } })
      .populate(ROUTE_POPULATE)
      .populate({ path: 'createdBy', select: 'fullName' })
      .sort({ createdAt: 1 });
  },
};
