import { AppError } from '../../common/errors/app-error';
import { dayRange, formatDateOnly } from '../../common/utils/date';
import { parseId, parseRefId } from '../../common/utils/ids';
import { verifyTicket } from '../../common/utils/ticket';
import { boardingRepository } from './repository';
import type {
  CheckInInput,
  ListBoardingTripsQuery,
  ScanTicketInput,
  UndoBoardingInput,
} from './schema';

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

async function boardingStats(tripId: string) {
  const bookings = await boardingRepository.findConfirmedBookingsForTrip(tripId);
  let totalPassengers = 0;
  let boarded = 0;

  for (const booking of bookings) {
    for (const seat of booking.seats) {
      totalPassengers += 1;
      if (seat.boardingStatus === 'BOARDED') boarded += 1;
    }
  }

  return { totalPassengers, boarded };
}

function passengersOf(booking: any) {
  return booking.seats.map((seat: any) => ({
    seatId: String(seat.seatId),
    seatNumber: seat.seatNumber,
    passengerName: seat.passengerName,
    boardingStatus: seat.boardingStatus,
  }));
}

async function loadBookingForTrip(bookingId: string, tripId: string) {
  const booking = await boardingRepository.findBookingById(bookingId);
  if (!booking) throw AppError.notFound('الحجز غير موجود');
  if (String(booking.tripId) !== tripId) {
    throw new AppError('WRONG_TRIP', 'التذكرة لرحلة أخرى');
  }
  if (booking.status !== 'CONFIRMED') {
    throw new AppError('BOOKING_NOT_CONFIRMED', 'الحجز غير مؤكد', [
      { field: 'status', message: booking.status },
    ]);
  }
  return booking;
}

export const boardingService = {
  async listTrips(query: ListBoardingTripsQuery) {
    const date = query.date ?? formatDateOnly(new Date());
    const { from, to } = dayRange(date);

    const trips = await boardingRepository.findTrips(from, to);
    const bookings = await boardingRepository.findConfirmedBookings(
      trips.map((trip) => String(trip._id)),
    );

    const counts = new Map<string, { totalPassengers: number; boarded: number }>();
    for (const booking of bookings) {
      const key = String(booking.tripId);
      const current = counts.get(key) ?? { totalPassengers: 0, boarded: 0 };
      current.totalPassengers += booking.seats.length;
      current.boarded += booking.seats.filter((seat) => seat.boardingStatus === 'BOARDED').length;
      counts.set(key, current);
    }

    return trips.map((trip: any) => {
      const count = counts.get(String(trip._id)) ?? { totalPassengers: 0, boarded: 0 };
      return {
        tripId: String(trip._id),
        origin: trip.routeId?.originCityId?.name,
        destination: trip.routeId?.destinationCityId?.name,
        departureDateTime: iso(trip.departureDateTime),
        bus: {
          busName: trip.busId?.busName,
          plateNumber: trip.busId?.plateNumber,
        },
        totalPassengers: count.totalPassengers,
        boarded: count.boarded,
      };
    });
  },

  async manifest(tripId: string) {
    const trip = await boardingRepository.findTripById(parseId(tripId, 'الرحلة').toString());
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');

    const bookings = await boardingRepository.findConfirmedBookingsForTrip(String(trip._id));
    const passengers = bookings.flatMap((booking) =>
      booking.seats.map((seat) => ({
        bookingId: String(booking._id),
        bookingReference: booking.bookingReference,
        bookingStatus: booking.status,
        seatId: String(seat.seatId),
        seatNumber: seat.seatNumber,
        passengerName: seat.passengerName,
        boardingStatus: seat.boardingStatus,
        boardedAt: iso(seat.boardedAt),
      })),
    );

    return {
      tripId: String(trip._id),
      totalPassengers: passengers.length,
      boarded: passengers.filter((passenger) => passenger.boardingStatus === 'BOARDED').length,
      passengers,
    };
  },

  async scan(input: ScanTicketInput) {
    const tripId = parseRefId(input.tripId, 'tripId');
    let bookingId: string;

    if (input.qrPayload) {
      const payload = verifyTicket(input.qrPayload);
      if (payload.tripId !== String(tripId)) {
        throw new AppError('WRONG_TRIP', 'التذكرة لرحلة أخرى');
      }
      bookingId = payload.bookingId;
    } else {
      const booking = await boardingRepository.findBookingByReference(
        input.bookingReference as string,
      );
      if (!booking) throw new AppError('INVALID_TICKET', 'رقم الحجز غير صحيح');
      if (String(booking.tripId) !== String(tripId)) {
        throw new AppError('WRONG_TRIP', 'التذكرة لرحلة أخرى');
      }
      bookingId = String(booking._id);
    }

    const booking = await loadBookingForTrip(bookingId, String(tripId));

    return {
      bookingId: String(booking._id),
      bookingReference: booking.bookingReference,
      passengers: passengersOf(booking),
    };
  },

  async checkIn(input: CheckInInput, actorId: string) {
    const tripId = parseRefId(input.tripId, 'tripId').toString();
    const trip = await boardingRepository.findTripById(tripId);
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');
    if (trip.status !== 'SCHEDULED') {
      throw AppError.validation('لا يمكن تسجيل الصعود لرحلة غير مجدولة', [
        { field: 'tripId', message: trip.status },
      ]);
    }

    const bookingId = parseId(input.bookingId, 'الحجز').toString();
    const booking = await loadBookingForTrip(bookingId, tripId);

    const alreadyBoarded = booking.seats.filter(
      (seat) =>
        input.seatIds.includes(String(seat.seatId)) && seat.boardingStatus === 'BOARDED',
    );
    if (alreadyBoarded.length > 0) {
      throw new AppError(
        'ALREADY_BOARDED',
        'بعض المقاعد صعدت مسبقاً',
        alreadyBoarded.map((seat) => ({
          seatId: String(seat.seatId),
          seatNumber: seat.seatNumber,
        })),
      );
    }

    const matched: string[] = [];
    for (const seatId of input.seatIds) {
      const seat = booking.seats.find((item) => String(item.seatId) === seatId);
      if (!seat) {
        throw AppError.validation('أحد المقاعد لا يتبع هذا الحجز', [
          { field: 'seatIds', seatId, message: 'مقعد غير موجود' },
        ]);
      }
      seat.boardingStatus = 'BOARDED';
      seat.boardedAt = new Date();
      seat.boardedBy = actorId as any;
      matched.push(seatId);
    }

    await booking.save();
    const stats = await boardingStats(tripId);

    return { checkedIn: matched, boarded: stats.boarded, totalPassengers: stats.totalPassengers };
  },

  async undo(input: UndoBoardingInput) {
    const tripId = parseRefId(input.tripId, 'tripId').toString();
    const trip = await boardingRepository.findTripById(tripId);
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');

    const bookingId = parseId(input.bookingId, 'الحجز').toString();
    const booking = await loadBookingForTrip(bookingId, tripId);

    const notBoarded = booking.seats.filter(
      (seat) =>
        input.seatIds.includes(String(seat.seatId)) && seat.boardingStatus !== 'BOARDED',
    );
    if (notBoarded.length > 0) {
      throw AppError.validation('بعض المقاعد لم تُسجَّل صعوداً بعد', [
        ...notBoarded.map((seat) => ({
          seatId: String(seat.seatId),
          seatNumber: seat.seatNumber,
        })),
      ]);
    }

    const matched: string[] = [];
    for (const seatId of input.seatIds) {
      const seat = booking.seats.find((item) => String(item.seatId) === seatId);
      if (!seat) {
        throw AppError.validation('أحد المقاعد لا يتبع هذا الحجز', [
          { field: 'seatIds', seatId, message: 'مقعد غير موجود' },
        ]);
      }
      seat.boardingStatus = 'NOT_BOARDED';
      seat.boardedAt = null;
      seat.boardedBy = null;
      matched.push(seatId);
    }

    await booking.save();
    const stats = await boardingStats(tripId);

    return { undone: matched, boarded: stats.boarded, totalPassengers: stats.totalPassengers };
  },
};
