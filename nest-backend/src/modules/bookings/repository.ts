import { Booking } from '../../models/booking.model';

const TRIP_POPULATE = {
  path: 'tripId',
  populate: [
    { path: 'routeId', populate: [
      { path: 'originCityId', select: 'name' },
      { path: 'destinationCityId', select: 'name' },
    ] },
    { path: 'busId', select: 'busName plateNumber' },
  ],
};

const CREATED_BY_POPULATE = { path: 'createdBy', select: 'fullName' };
const CUSTOMER_POPULATE = { path: 'customerId', select: 'fullName phone' };

export const bookingsRepository = {
  findMany(filter: Record<string, unknown>, withCreatedBy = false) {
    const query = Booking.find(filter).populate(TRIP_POPULATE).sort({ createdAt: -1 });
    if (withCreatedBy) query.populate(CREATED_BY_POPULATE);
    return query;
  },

  findById(id: string, withCreatedBy = false) {
    const query = Booking.findById(id).populate(TRIP_POPULATE).populate(CUSTOMER_POPULATE);
    if (withCreatedBy) query.populate(CREATED_BY_POPULATE);
    return query;
  },

  findRawById(id: string) {
    return Booking.findById(id);
  },

  findByReference(reference: string) {
    return Booking.findOne({ bookingReference: reference.toUpperCase() })
      .populate(TRIP_POPULATE)
      .populate(CUSTOMER_POPULATE);
  },

  count(filter: Record<string, unknown>) {
    return Booking.countDocuments(filter);
  },

  create(input: Record<string, unknown>) {
    return Booking.create(input);
  },
};
