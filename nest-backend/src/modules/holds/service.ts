import { env } from '../../config/env';
import { ROLES } from '../../common/constants/roles';
import { AppError } from '../../common/errors/app-error';
import { addMinutes } from '../../common/utils/date';
import { parseId, parseRefId } from '../../common/utils/ids';
import { Hold } from '../../models/hold.model';
import { SeatReservation } from '../../models/seat-reservation.model';
import { Trip } from '../../models/trip.model';
import { holdsRepository } from './repository';
import type { CreateHoldInput } from './schema';

async function loadTripLayout(tripId: string) {
  return Trip.findById(tripId)
    .populate({
      path: 'busId',
      populate: { path: 'seatLayoutId', select: 'name totalSeats seats' },
    })
    .lean();
}

export const holdsService = {
  async create(input: CreateHoldInput, userId: string) {
    const tripId = parseRefId(input.tripId, 'tripId');
    const seatIds = input.seatIds.map((seatId) => parseRefId(seatId, 'seatIds'));

    const trip = await loadTripLayout(String(tripId));
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');
    if (trip.status !== 'SCHEDULED') {
      throw AppError.validation('لا يمكن احتجاز مقاعد في رحلة غير مجدولة', [
        { field: 'tripId', message: trip.status },
      ]);
    }
    if (trip.departureDateTime.getTime() <= Date.now()) {
      throw AppError.validation('لا يمكن احتجاز مقاعد في رحلة مضت', [
        { field: 'tripId', message: 'رحلة ماضية' },
      ]);
    }

    const layout = (trip as any).busId?.seatLayoutId;
    const seatMap = new Map<string, any>(
      (layout?.seats ?? []).map((seat: any) => [String(seat._id), seat]),
    );

    const invalidSeats: { field: string; message: string; seatId: string }[] = [];
    for (const seatId of seatIds) {
      const seat = seatMap.get(String(seatId));
      if (!seat) {
        invalidSeats.push({ field: 'seatIds', message: 'مقعد لا يتبع هذه الرحلة', seatId: String(seatId) });
      } else if (!seat.isActive) {
        invalidSeats.push({ field: 'seatIds', message: 'مقعد معطّل', seatId: String(seatId) });
      }
    }
    if (invalidSeats.length > 0) {
      throw AppError.validation('مقاعد غير صالحة', invalidSeats);
    }

    const existing = await SeatReservation.find({
      tripId,
      seatId: { $in: seatIds },
      active: true,
    }).lean();

    if (existing.length > 0) {
      throw new AppError(
        'SEAT_ALREADY_BOOKED',
        'بعض المقاعد المطلوبة غير متاحة',
        existing.map((reservation) => ({
          seatId: String(reservation.seatId),
          seatNumber: seatMap.get(String(reservation.seatId))?.seatNumber,
        })),
      );
    }

    const expiresAt = addMinutes(new Date(), env.HOLD_MINUTES);
    const hold = await holdsRepository.create({
      tripId,
      seatIds,
      userId,
      status: 'ACTIVE',
      expiresAt,
    });

    try {
      await SeatReservation.insertMany(
        seatIds.map((seatId) => ({
          tripId,
          seatId,
          type: 'HOLD',
          refId: hold._id,
          userId,
          active: true,
        })),
        { ordered: true },
      );
    } catch (error) {
      await SeatReservation.deleteMany({ refId: hold._id, type: 'HOLD' });
      await Hold.deleteOne({ _id: hold._id });

      if ((error as { code?: number }).code === 11000) {
        throw new AppError('SEAT_ALREADY_BOOKED', 'بعض المقاعد المطلوبة غير متاحة', [
          { field: 'seatIds', message: 'تم حجز أحد المقاعد في نفس اللحظة' },
        ]);
      }
      throw error;
    }

    return {
      holdId: String(hold._id),
      tripId: String(hold.tripId),
      seatIds: hold.seatIds.map(String),
      expiresAt: hold.expiresAt.toISOString(),
    };
  },

  async release(holdId: string, userId: string, role: string) {
    const hold = await holdsRepository.findById(parseId(holdId, 'الاحتجاز').toString());
    if (!hold) throw AppError.notFound('الاحتجاز غير موجود');

    if (role !== ROLES.ADMIN && String(hold.userId) !== userId) {
      throw AppError.forbidden('لا تملك صلاحية تحرير هذا الاحتجاز');
    }

    if (hold.status === 'ACTIVE') {
      hold.status = 'RELEASED';
      await hold.save();
      await SeatReservation.updateMany(
        { refId: hold._id, type: 'HOLD', active: true },
        { $set: { active: false } },
      );
    }

    return { released: true };
  },
};
