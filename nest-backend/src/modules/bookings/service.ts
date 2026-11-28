import { randomInt } from 'crypto';

import { ROLES, type Role } from '../../common/constants/roles';
import { AppError } from '../../common/errors/app-error';
import { emitEvent } from '../../common/events/event-bus';
import { addMinutes } from '../../common/utils/date';
import { parseId, parseRefId } from '../../common/utils/ids';
import { buildPaginationMeta, parsePagination } from '../../common/utils/pagination';
import {
  serializeBookingDetail,
  serializeBookingSummary,
} from '../../common/utils/serializers';
import { signTicket } from '../../common/utils/ticket';
import { env } from '../../config/env';
import { Hold } from '../../models/hold.model';
import { Payment } from '../../models/payment.model';
import { SeatReservation } from '../../models/seat-reservation.model';
import { Trip } from '../../models/trip.model';
import { User } from '../../models/user.model';
import { bookingsRepository } from './repository';
import { computeRefund } from './refund-policy';
import type {
  CancelBookingInput,
  CreateBookingInput,
  ListBookingsQuery,
  UpdateBookingInput,
} from './schema';

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateReference(): string {
  let suffix = '';
  for (let index = 0; index < 6; index += 1) {
    suffix += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  }
  return `BK-${suffix}`;
}

function isStaff(role: Role): boolean {
  return role === ROLES.ADMIN || role === ROLES.RECEPTIONIST;
}

function customerIdOf(booking: any): string | undefined {
  const value = booking.customerId?._id ?? booking.customerId;
  return value ? String(value) : undefined;
}

function assertViewable(booking: any, actor: { id: string; role: Role }): void {
  if (isStaff(actor.role)) return;
  if (actor.role === ROLES.CUSTOMER && customerIdOf(booking) === actor.id) return;
  throw AppError.forbidden('لا تملك صلاحية الوصول إلى هذا الحجز');
}

async function assertCustomerExists(customerId: string): Promise<void> {
  const customer = await User.findById(customerId).lean();
  if (!customer || customer.role !== ROLES.CUSTOMER || !customer.isActive) {
    throw AppError.validation('الزبون غير موجود أو غير فعّال', [
      { field: 'customerId', message: 'معرّف غير صالح' },
    ]);
  }
}

async function expireHold(holdId: unknown): Promise<void> {
  await Hold.updateOne({ _id: holdId, status: 'ACTIVE' }, { $set: { status: 'EXPIRED' } });
  await SeatReservation.updateMany(
    { refId: holdId, type: 'HOLD', active: true },
    { $set: { active: false } },
  );
}

function summary(booking: any) {
  return serializeBookingSummary(booking, booking.tripId);
}

function detail(booking: any) {
  return serializeBookingDetail(booking, booking.tripId);
}

export const bookingsService = {
  async create(input: CreateBookingInput, actor: { id: string; role: Role }) {
    const tripId = parseRefId(input.tripId, 'tripId');
    const holdId = parseRefId(input.holdId, 'holdId');

    const hold = await Hold.findById(holdId);
    if (!hold) throw AppError.notFound('الاحتجاز غير موجود');

    if (String(hold.userId) !== actor.id) {
      throw AppError.forbidden('لا تملك صلاحية استخدام هذا الاحتجاز');
    }
    if (String(hold.tripId) !== String(tripId)) {
      throw AppError.validation('الاحتجاز لا يتبع الرحلة المحددة', [
        { field: 'holdId', message: 'رحلة مختلفة' },
      ]);
    }
    if (hold.status !== 'ACTIVE') {
      throw new AppError('HOLD_EXPIRED', 'انتهت صلاحية الاحتجاز، أعد اختيار المقاعد');
    }
    if (hold.expiresAt.getTime() <= Date.now()) {
      await expireHold(hold._id);
      throw new AppError('HOLD_EXPIRED', 'انتهت مهلة الاحتجاز المؤقت، أعد اختيار المقاعد');
    }

    const holdSeatIds = hold.seatIds.map(String).sort();
    const passengerSeatIds = input.passengers.map((passenger) => passenger.seatId).sort();
    if (
      holdSeatIds.length !== passengerSeatIds.length ||
      holdSeatIds.some((seatId, index) => seatId !== passengerSeatIds[index])
    ) {
      throw AppError.validation('قائمة المسافرين يجب أن تطابق المقاعد المحتجزة تماماً', [
        { field: 'passengers', message: 'مقاعد غير مطابقة للاحتجاز' },
      ]);
    }

    const trip = await Trip.findById(tripId)
      .populate({
        path: 'busId',
        populate: { path: 'seatLayoutId', select: 'name totalSeats seats' },
      })
      .lean();

    if (!trip) throw AppError.notFound('الرحلة غير موجودة');
    if (trip.status !== 'SCHEDULED') {
      throw AppError.validation('لا يمكن الحجز في رحلة غير مجدولة', [
        { field: 'tripId', message: trip.status },
      ]);
    }
    if (trip.departureDateTime.getTime() <= Date.now()) {
      throw AppError.validation('لا يمكن الحجز في رحلة مضت', [
        { field: 'tripId', message: 'رحلة ماضية' },
      ]);
    }

    let customerId: string;
    if (actor.role === ROLES.CUSTOMER) {
      customerId = actor.id;
    } else {
      if (!input.customerId) {
        throw AppError.validation('معرّف الزبون مطلوب عند الحجز من الاستقبال', [
          { field: 'customerId', message: 'مطلوب' },
        ]);
      }
      customerId = input.customerId;
      await assertCustomerExists(customerId);
    }

    const layout = (trip as any).busId?.seatLayoutId;
    const seatMap = new Map<string, any>(
      (layout?.seats ?? []).map((seat: any) => [String(seat._id), seat]),
    );

    const seats = input.passengers.map((passenger) => {
      const seat = seatMap.get(passenger.seatId);
      if (!seat) {
        throw AppError.validation('أحد المقاعد لا يتبع هذه الرحلة', [
          { field: 'passengers', seatId: passenger.seatId, message: 'مقعد غير موجود' },
        ]);
      }
      if (!seat.isActive) {
        throw AppError.validation('أحد المقاعد معطّل', [
          { field: 'passengers', seatId: passenger.seatId, message: 'مقعد معطّل' },
        ]);
      }

      return {
        seatId: seat._id,
        seatNumber: seat.seatNumber,
        passengerName: passenger.passengerName,
        ...(passenger.passengerPhone ? { passengerPhone: passenger.passengerPhone } : {}),
        ...(passenger.passengerDocument
          ? { passengerDocument: passenger.passengerDocument }
          : {}),
        seatPrice: trip.price,
        boardingStatus: 'NOT_BOARDED' as const,
      };
    });

    const paymentDeadline = addMinutes(new Date(), env.PAYMENT_DEADLINE_MINUTES);
    const expiresAt = new Date(
      Math.min(paymentDeadline.getTime(), trip.departureDateTime.getTime()),
    );

    let booking: any = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        booking = await bookingsRepository.create({
          bookingReference: generateReference(),
          tripId,
          customerId,
          createdBy: actor.id,
          status: 'PENDING',
          paymentStatus: 'UNPAID',
          totalPrice: trip.price * seats.length,
          paidAmount: 0,
          refundAmount: 0,
          expiresAt,
          seats,
        });
        break;
      } catch (error) {
        const duplicate =
          (error as { code?: number; keyValue?: Record<string, unknown> }).code === 11000;
        if (!duplicate || attempt === 4) throw error;
      }
    }

    if (!booking) {
      throw AppError.badRequest('تعذّر إنشاء الحجز، أعد المحاولة');
    }

    const converted = await SeatReservation.updateMany(
      { refId: hold._id, type: 'HOLD', active: true },
      { $set: { type: 'BOOKING', refId: booking._id, userId: customerId } },
    );

    if (converted.modifiedCount !== hold.seatIds.length) {
      await booking.deleteOne();
      await expireHold(hold._id);
      throw new AppError('HOLD_EXPIRED', 'انتهت صلاحية الاحتجاز، أعد اختيار المقاعد');
    }

    hold.status = 'CONVERTED';
    await hold.save();

    const created = await bookingsRepository.findById(String(booking._id));
    if (!created) throw AppError.notFound('الحجز غير موجود');
    return summary(created);
  },

  async listMine(query: ListBookingsQuery, userId: string) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = { customerId: parseRefId(userId, 'customerId') };

    if (query.status) filter.status = query.status;
    if (query.q) filter.bookingReference = new RegExp(query.q, 'i');

    const [bookings, total] = await Promise.all([
      bookingsRepository
        .findMany(filter)
        .skip(pagination.skip)
        .limit(pagination.take),
      bookingsRepository.count(filter),
    ]);

    return {
      data: bookings.map(summary),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async list(query: ListBookingsQuery, actor: { id: string; role: Role }) {
    const pagination = parsePagination(query);
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.q) filter.bookingReference = new RegExp(query.q, 'i');
    if (actor.role === ROLES.RECEPTIONIST && query.scope !== 'all') {
      filter.createdBy = parseRefId(actor.id, 'createdBy');
    }

    const [bookings, total] = await Promise.all([
      bookingsRepository
        .findMany(filter)
        .skip(pagination.skip)
        .limit(pagination.take),
      bookingsRepository.count(filter),
    ]);

    return {
      data: bookings.map(summary),
      meta: buildPaginationMeta(pagination, total),
    };
  },

  async byReference(reference: string, actor: { id: string; role: Role }) {
    if (!isStaff(actor.role)) throw AppError.forbidden();
    const booking = await bookingsRepository.findByReference(reference);
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    return detail(booking);
  },

  async get(id: string, actor: { id: string; role: Role }) {
    const booking = await bookingsRepository.findById(parseId(id, 'الحجز').toString());
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    assertViewable(booking, actor);
    return detail(booking);
  },

  async update(id: string, input: UpdateBookingInput, actor: { id: string; role: Role }) {
    if (!isStaff(actor.role)) throw AppError.forbidden();

    const booking = await bookingsRepository.findRawById(parseId(id, 'الحجز').toString());
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw AppError.validation('لا يمكن تعديل حجز في حالته الحالية', [
        { field: 'status', message: booking.status },
      ]);
    }

    for (const passenger of input.passengers) {
      const seat = booking.seats.find((item) => String(item.seatId) === passenger.seatId);
      if (!seat) {
        throw AppError.validation('أحد المقاعد لا يتبع هذا الحجز', [
          { field: 'passengers', seatId: passenger.seatId, message: 'مقعد غير موجود' },
        ]);
      }

      if (passenger.passengerName !== undefined) seat.passengerName = passenger.passengerName;
      if (passenger.passengerPhone !== undefined) seat.passengerPhone = passenger.passengerPhone;
      if (passenger.passengerDocument !== undefined) {
        seat.passengerDocument = passenger.passengerDocument;
      }
    }

    await booking.save();
    const updated = await bookingsRepository.findById(id);
    if (!updated) throw AppError.notFound('الحجز غير موجود');
    return detail(updated);
  },

  async cancel(id: string, input: CancelBookingInput, actor: { id: string; role: Role }) {
    const booking = await bookingsRepository.findRawById(parseId(id, 'الحجز').toString());
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    assertViewable(booking, actor);

    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      const error = new AppError('CANCEL_NOT_ALLOWED', 'لا يسمح بإلغاء الحجز في حالته الحالية', [
        { field: 'status', message: booking.status },
      ]);
      if (input.confirm) throw error;
      return { allowed: false, refundAmount: 0, refundPercent: 0 };
    }

    const trip = await Trip.findById(booking.tripId).lean();
    if (!trip) throw AppError.notFound('الرحلة غير موجودة');

    const refund = computeRefund(trip.departureDateTime, booking.paidAmount);
    const preview = {
      allowed: refund.allowed,
      refundAmount: refund.refundAmount,
      refundPercent: refund.refundPercent,
    };

    if (!input.confirm) return preview;
    if (!refund.allowed) {
      throw new AppError('CANCEL_NOT_ALLOWED', 'لا يسمح بإلغاء الحجز بعد انطلاق الرحلة', [
        { field: 'tripId', message: 'انطلقت الرحلة' },
      ]);
    }

    booking.status = 'CANCELLED';
    booking.cancelledAt = new Date();
    booking.cancellationReason = input.reason;
    booking.expiresAt = null;

    if (refund.refundAmount > 0) {
      await Payment.create({
        bookingId: booking._id,
        amount: refund.refundAmount,
        method: 'CASH',
        type: 'REFUND',
        createdBy: actor.id,
        reason: `استرداد عند إلغاء الحجز: ${input.reason}`,
      });
      booking.refundAmount = (booking.refundAmount ?? 0) + refund.refundAmount;
      booking.paymentStatus = 'REFUNDED';
    }

    await booking.save();
    await SeatReservation.updateMany(
      { refId: booking._id, type: 'BOOKING', active: true },
      { $set: { active: false } },
    );

    await emitEvent({
      type: 'booking.cancelled',
      bookingId: String(booking._id),
      bookingReference: booking.bookingReference,
      customerId: booking.customerId ? String(booking.customerId) : undefined,
      reason: input.reason,
    });

    return { ...preview, cancelled: true };
  },

  async ticket(id: string, actor: { id: string; role: Role }) {
    const booking = await bookingsRepository.findById(parseId(id, 'الحجز').toString());
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    assertViewable(booking, actor);

    if (!['CONFIRMED', 'COMPLETED'].includes(booking.status)) {
      throw new AppError('BOOKING_NOT_CONFIRMED', 'الحجز غير مؤكد بعد', [
        { field: 'status', message: booking.status },
      ]);
    }

    const qrPayload = signTicket({
      bookingId: String(booking._id),
      tripId: String(booking.tripId?._id ?? booking.tripId),
      reference: booking.bookingReference,
    });

    const serialized = detail(booking);
    return {
      bookingId: String(booking._id),
      bookingReference: booking.bookingReference,
      qrPayload,
      status: booking.status,
      trip: serialized.trip,
      passengers: serialized.passengers,
    };
  },

  async receipt(id: string, actor: { id: string; role: Role }) {
    if (!isStaff(actor.role)) throw AppError.forbidden();

    const booking = await bookingsRepository.findById(
      parseId(id, 'الحجز').toString(),
      true,
    );
    if (!booking) throw AppError.notFound('الحجز غير موجود');

    const lastPayment = await Payment.findOne({
      bookingId: booking._id,
      type: 'PAYMENT',
    })
      .sort({ createdAt: -1 })
      .lean();

    const serialized = detail(booking);
    const createdBy = (booking as any).createdBy;

    return {
      bookingReference: booking.bookingReference,
      companyName: env.COMPANY_NAME,
      trip: serialized.trip,
      passengers: serialized.passengers,
      amount: booking.totalPrice,
      paidAmount: booking.paidAmount,
      paymentStatus: booking.paymentStatus,
      employee: createdBy?._id
        ? { id: String(createdBy._id), fullName: createdBy.fullName }
        : null,
      paymentDate: lastPayment?.createdAt?.toISOString?.() ?? null,
      issuedAt: new Date().toISOString(),
    };
  },
};
