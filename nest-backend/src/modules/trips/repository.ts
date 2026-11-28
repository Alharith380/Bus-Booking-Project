import { Trip } from '../../models/trip.model';

const ROUTE_POPULATE = {
  path: 'routeId',
  populate: [
    { path: 'originCityId', select: 'name' },
    { path: 'destinationCityId', select: 'name' },
  ],
};

const BUS_POPULATE = {
  path: 'busId',
  populate: [
    { path: 'busTypeId', select: 'name' },
    { path: 'seatLayoutId', select: 'name totalSeats seats' },
  ],
};

const CREW_POPULATE = [
  { path: 'driverId', select: 'fullName' },
  { path: 'assistantId', select: 'fullName' },
];

export const tripsRepository = {
  findMany(filter: Record<string, unknown>, withCrew = false) {
    const query = Trip.find(filter)
      .populate(ROUTE_POPULATE)
      .populate(BUS_POPULATE)
      .sort({ departureDateTime: 1 });
    if (withCrew) query.populate(CREW_POPULATE);
    return query;
  },

  findById(id: string, withCrew = false) {
    const query = Trip.findById(id).populate(ROUTE_POPULATE).populate(BUS_POPULATE);
    if (withCrew) query.populate(CREW_POPULATE);
    return query;
  },

  findRawById(id: string) {
    return Trip.findById(id);
  },

  findDuplicate(
    routeId: unknown,
    busId: unknown,
    departureDateTime: Date,
    excludeTripId?: string,
  ) {
    const filter: Record<string, unknown> = {
      routeId,
      busId,
      departureDateTime,
      status: { $ne: 'CANCELLED' },
    };
    if (excludeTripId) filter._id = { $ne: excludeTripId };
    return Trip.findOne(filter).lean();
  },

  create(input: Record<string, unknown>) {
    return Trip.create(input);
  },

  updateById(id: string, input: Record<string, unknown>) {
    return Trip.findByIdAndUpdate(id, input, { new: true, runValidators: true });
  },

  count(filter: Record<string, unknown>) {
    return Trip.countDocuments(filter);
  },
};
