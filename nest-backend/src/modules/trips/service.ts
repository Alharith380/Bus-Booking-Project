import type { Types } from 'mongoose';

import { ROLES, type Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/app-error';
import { emitEvent } from '../../common/events/event-bus';
import { dayRange } from '../../common/utils/date';
import { parseId, parseRefId } from '../../common/utils/ids';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import { serializeTrip } from '../../common/utils/serializers';
import { Booking } from '../../models/booking.model';
import { Bus } from '../../models/bus.model';
import { Route } from '../../models/route.model';
import { SeatReservation } from '../../models/seat-reservation.model';
import { Trip } from '../../models/trip.model';
import { activeSeats, reservationCounts } from './availability';
import { checkBusConflict, validateCrewAssignment } from './conflicts';
import { tripsRepository } from './repository';
import type {
  CreateTripInput,
  ListTripsQuery,
  SearchTripsQuery,
  UpdateTripInput,
} from './schema';

function parseDateTime(value: string, field: string): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw AppError.validation('تاريخ غير صالح', [{ field, message: 'صيغة التاريخ غير صحيحة' }]);
  }
  return date;
}

async function assertRoute(routeId: Types.ObjectId): Promise<void> {
  const route = await Route.findById(routeId).lean();
  if (!route) {
    throw AppError.validation('المسار غير موجود', [{ field: 'routeId', message: 'معرّف غير موجود' }]);
  }
  if (!route.isActive) {
    throw AppError.validation('المسار معطّل', [{ field: 'routeId', message: 'معطّل' }]);
  }
}

async function assertBus(busId: Types.ObjectId): Promise<void> {
  const bus = await Bus.findById(busId).lean();
  if (!bus) {
    throw AppError.validation('البولمان غير موجود', [{ field: 'busId', message: 'معرّف غير موجود' }]);
  }
  if (bus.status !== 'ACTIVE') {
    throw AppError.validation('البولمان غير متاح للتشغيل', [
      { field: 'busId', message: `الحالة ${bus.status}` },
    ]);
  }
}

function includeCrew(role?: Role): boolean {
  return role === ROLES.ADMIN || role === ROLES.SUPERVISOR;
}

async function serializeMany(trips: any[], role?: Role) {
  const counts = await reservationCounts(trips.map((trip) => trip._id));
  const crew = includeCrew(role);

  return trips.map((trip) => {
    const layout = trip.busId?.seatLayoutId;
    const totalSeats = layout?.totalSeats ?? 0;
    const reserved = counts.get(String(trip._id)) ?? 0;
    const availableSeats = Math.max(0, activeSeats(layout ?? {}) - reserved);

    return serializeTrip(trip, { availableSeats, totalSeats, includeCrew: crew });
  });
}

export const tripsService = {
  async search(query: SearchTripsQuery) {
    const now = new Date();
    const filter: Record<string, unknown> = {
      status: 'SCHEDULED',
      departureDateTime: { $gte: now },
    };

    if (query.date) {
      const { from, to } = dayRange(query.date);
      filter.departureDateTime = {
        $gte: from.getTime() > now.getTime() ? from : now,
        $lte: to,
      };
    }

    if (query.originCityId || query.destinationCityId) {
      const routeFilter: Record<string, unknown> = {};
      if (query.originCityId) {
        routeFilter.originCityId = parseRefId(query.originCityId, 'originCityId');
      }
      if (query.destinationCityId) {
        routeFilter.destinationCityId = parseRefId(query.destinationCityId, 'destinationCityId');
      }
      const routes = await Route.find(routeFilter).select('_id').lean();
      filter.routeId = { $in: routes.map((route) => route._id) };
    }

    const trips = await tripsRepository.findMany(filter);
    const serialized = await serializeMany(trips);
    return serialized.filter((trip) => trip.availableSeats > 0);
  },

  async list(query: ListTripsQuery, role: Role) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.date) {
      const { from, to } = dayRange(query.date);
      filter.departureDateTime = { $gte: from, $lte: to };
    }

    const [trips, total] = await Promise.all([
      tripsRepository
        .findMany(filter, includeCrew(role))
        .skip(pagination.skip)
        .limit(pagination.take),
      tripsRepository.count(filter),
    ]);

    return {
      data: await serializeMany(trips, role),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async get(id: string, role?: Role) {
    const trip = await tripsRepository.findById(parseId(id, 'الرحلة').toString(), includeCrew(role));
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');
    const [serialized] = await serializeMany([trip], role);
    return serialized;
  },

  async seats(id: string, viewerId?: string) {
    const tripId = parseId(id, 'الرحلة');
    const trip = await Trip.findById(tripId)
      .populate({
        path: 'busId',
        populate: { path: 'seatLayoutId', select: 'name totalSeats seats' },
      })
      .lean();

    if (!trip) throw AppError.notFound('الرحلة غير موجودة');

    const layout = (trip as any).busId?.seatLayoutId;
    const seats = layout?.seats ?? [];
    const reservations = await SeatReservation.find({ tripId, active: true }).lean();
    const bySeat = new Map(reservations.map((item) => [String(item.seatId), item]));

    return {
      tripId: String(trip._id),
      totalSeats: layout?.totalSeats ?? seats.length,
      seats: seats.map((seat: any) => {
        const reservation = bySeat.get(String(seat._id));
        let state: 'AVAILABLE' | 'HELD' | 'BOOKED' = 'AVAILABLE';
        let heldByMe = false;

        if (reservation) {
          if (reservation.type === 'BOOKING') {
            state = 'BOOKED';
          } else {
            state = 'HELD';
            heldByMe = Boolean(viewerId) && String(reservation.userId) === String(viewerId);
          }
        }

        return {
          seatId: String(seat._id),
          seatNumber: seat.seatNumber,
          rowNumber: seat.rowNumber,
          columnPosition: seat.columnPosition,
          seatType: seat.seatType,
          state,
          heldByMe,
          isActive: seat.isActive,
        };
      }),
    };
  },

  async create(input: CreateTripInput, userId: string) {
    const routeId = parseRefId(input.routeId, 'routeId');
    const busId = parseRefId(input.busId, 'busId');
    const departure = parseDateTime(input.departureDateTime, 'departureDateTime');
    const arrival = parseDateTime(input.arrivalDateTime, 'arrivalDateTime');

    if (arrival.getTime() <= departure.getTime()) {
      throw AppError.validation('وقت الوصول يجب أن يكون بعد وقت الانطلاق', [
        { field: 'arrivalDateTime', message: 'قبل وقت الانطلاق' },
      ]);
    }

    await assertRoute(routeId);
    await assertBus(busId);

    const duplicate = await tripsRepository.findDuplicate(routeId, busId, departure);
    if (duplicate) {
      throw new AppError('DUPLICATE_TRIP', 'توجد رحلة مطابقة لنفس المسار والبولمان والموعد');
    }

    const busConflict = await checkBusConflict(busId, departure, arrival);
    if (busConflict) {
      throw new AppError('BUS_CONFLICT', 'البولمان مشغول برحلة متداخلة', [
        { field: 'busId', tripId: String(busConflict._id) },
      ]);
    }

    const driverId = input.driverId ? parseRefId(input.driverId, 'driverId') : null;
    const assistantId = input.assistantId ? parseRefId(input.assistantId, 'assistantId') : null;
    await validateCrewAssignment(driverId, assistantId, departure, arrival);

    const trip = await tripsRepository.create({
      routeId,
      busId,
      departureDateTime: departure,
      arrivalDateTime: arrival,
      price: input.price,
      driverId,
      assistantId,
      createdBy: userId,
    });

    return tripsService.get(String(trip._id), ROLES.ADMIN);
  },

  async update(id: string, input: UpdateTripInput) {
    const raw = await tripsRepository.findRawById(parseId(id, 'الرحلة').toString());
    if (!raw) throw AppError.notFound('الرحلة غير موجودة');
    if (raw.status !== 'SCHEDULED') {
      throw AppError.validation('لا يمكن تعديل رحلة ملغاة أو منتهية', [
        { field: 'status', message: raw.status },
      ]);
    }

    const routeId = input.routeId
      ? parseRefId(input.routeId, 'routeId')
      : (raw.routeId as unknown as Types.ObjectId);
    const busId = input.busId
      ? parseRefId(input.busId, 'busId')
      : (raw.busId as unknown as Types.ObjectId);
    const departure = input.departureDateTime
      ? parseDateTime(input.departureDateTime, 'departureDateTime')
      : raw.departureDateTime;
    const arrival = input.arrivalDateTime
      ? parseDateTime(input.arrivalDateTime, 'arrivalDateTime')
      : raw.arrivalDateTime;

    if (arrival.getTime() <= departure.getTime()) {
      throw AppError.validation('وقت الوصول يجب أن يكون بعد وقت الانطلاق', [
        { field: 'arrivalDateTime', message: 'قبل وقت الانطلاق' },
      ]);
    }

    if (input.routeId) await assertRoute(routeId);
    if (input.busId) await assertBus(busId);

    const routeChanged = String(routeId) !== String(raw.routeId);
    const busChanged = String(busId) !== String(raw.busId);
    const timeChanged = departure.getTime() !== raw.departureDateTime.getTime();

    if (routeChanged || busChanged || timeChanged) {
      const duplicate = await tripsRepository.findDuplicate(routeId, busId, departure, id);
      if (duplicate) {
        throw new AppError('DUPLICATE_TRIP', 'توجد رحلة مطابقة لنفس المسار والبولمان والموعد');
      }
    }

    if (busChanged || timeChanged) {
      const busConflict = await checkBusConflict(busId, departure, arrival, id);
      if (busConflict) {
        throw new AppError('BUS_CONFLICT', 'البولمان مشغول برحلة متداخلة', [
          { field: 'busId', tripId: String(busConflict._id) },
        ]);
      }
    }

    const driverId =
      input.driverId === undefined
        ? (raw.driverId as Types.ObjectId | null | undefined)
        : input.driverId
          ? parseRefId(input.driverId, 'driverId')
          : null;
    const assistantId =
      input.assistantId === undefined
        ? (raw.assistantId as Types.ObjectId | null | undefined)
        : input.assistantId
          ? parseRefId(input.assistantId, 'assistantId')
          : null;

    if (timeChanged || input.driverId !== undefined || input.assistantId !== undefined) {
      await validateCrewAssignment(driverId, assistantId, departure, arrival, id);
    }

    await tripsRepository.updateById(id, {
      ...(input.routeId ? { routeId } : {}),
      ...(input.busId ? { busId } : {}),
      ...(input.departureDateTime ? { departureDateTime: departure } : {}),
      ...(input.arrivalDateTime ? { arrivalDateTime: arrival } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.driverId !== undefined ? { driverId } : {}),
      ...(input.assistantId !== undefined ? { assistantId } : {}),
    });

    if (timeChanged) {
      await emitEvent({ type: 'trip.timeChanged', tripId: id, departureDateTime: departure });
    }

    return tripsService.get(id, ROLES.ADMIN);
  },

  async cancel(id: string, reason: string, confirm: boolean) {
    const trip = await tripsRepository.findRawById(parseId(id, 'الرحلة').toString());
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');
    if (trip.status === 'CANCELLED') {
      throw AppError.validation('الرحلة ملغاة مسبقاً', [{ field: 'status', message: 'CANCELLED' }]);
    }
    if (trip.status === 'COMPLETED') {
      throw AppError.validation('لا يمكن إلغاء رحلة منتهية', [{ field: 'status', message: 'COMPLETED' }]);
    }

    const activeStatuses = ['PENDING', 'CONFIRMED'];
    const affectedBookings = await Booking.countDocuments({
      tripId: trip._id,
      status: { $in: activeStatuses },
    });

    if (!confirm) {
      return { affectedBookings, willCancel: false };
    }

    const bookings = await Booking.find({ tripId: trip._id, status: { $in: activeStatuses } })
      .select('customerId')
      .lean();
    const customerIds = [
      ...new Set(
        bookings
          .map((booking) => booking.customerId)
          .filter((value): value is Types.ObjectId => Boolean(value))
          .map(String),
      ),
    ];

    await Booking.updateMany(
      { tripId: trip._id, status: { $in: activeStatuses } },
      {
        $set: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: reason,
          expiresAt: null,
        },
      },
    );
    await SeatReservation.updateMany({ tripId: trip._id, active: true }, { $set: { active: false } });

    trip.status = 'CANCELLED';
    trip.cancellationReason = reason;
    await trip.save();

    await emitEvent({
      type: 'trip.cancelled',
      tripId: String(trip._id),
      reason,
      customerIds,
      affectedBookings,
    });

    return { affectedBookings, willCancel: true, notified: customerIds.length };
  },

  async complete(id: string) {
    const trip = await tripsRepository.findRawById(parseId(id, 'الرحلة').toString());
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');
    if (trip.status === 'CANCELLED') {
      throw AppError.validation('لا يمكن إنهاء رحلة ملغاة', [{ field: 'status', message: 'CANCELLED' }]);
    }
    if (trip.status === 'COMPLETED') {
      return { completed: true, completedBookings: 0 };
    }

    trip.status = 'COMPLETED';
    await trip.save();

    const result = await Booking.updateMany(
      { tripId: trip._id, status: 'CONFIRMED' },
      { $set: { status: 'COMPLETED' } },
    );
    await SeatReservation.updateMany({ tripId: trip._id, active: true }, { $set: { active: false } });

    return { completed: true, completedBookings: result.modifiedCount };
  },
};
