import { ROLES, type Role } from '../../common/constants/roles';
import { env } from '../../config/env';
import { AppError } from '../../common/errors/app-error';
import { emitEvent } from '../../common/events/event-bus';
import { parseId } from '../../common/utils/ids';
import type { HydratedDocument } from 'mongoose';
import {
  serializeBookingSummary,
  serializePayment,
} from '../../common/utils/serializers';
import Stripe from 'stripe';

import { Booking, type IBooking } from '../../models/booking.model';
import { SeatReservation } from '../../models/seat-reservation.model';
import { bookingsRepository } from '../bookings/repository';
import { paymentsRepository } from './repository';
import { isPaidCheckoutForBooking, usdCentsForSyp } from './stripe-checkout';
import type { RefundInput } from './schema';

function isStaff(role: Role): boolean {
  return role === ROLES.ADMIN || role === ROLES.RECEPTIONIST;
}

function stripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw AppError.badRequest('Stripe غير مُعدّ (STRIPE_SECRET_KEY مفقود)');
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
}

async function bookingSummary(bookingId: unknown) {
  const booking = await bookingsRepository.findById(String(bookingId));
  if (!booking) throw AppError.notFound('الحجز غير موجود');
  return serializeBookingSummary(booking, booking.tripId);
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

async function confirmBookingFromStripePayment(
  booking: HydratedDocument<IBooking>,
  amountSyp: number,
  sessionId: string,
): Promise<void> {
  if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') return;
  if (booking.status !== 'PENDING') {
    throw new AppError('BOOKING_NOT_CONFIRMED', 'لا يمكن تأكيد حجز في حالته الحالية', [
      { field: 'status', message: booking.status },
    ]);
  }
  if (booking.expiresAt && booking.expiresAt.getTime() <= Date.now()) {
    throw new AppError('BOOKING_EXPIRED', 'انتهت مهلة الدفع، تواصل مع الإدارة');
  }

  const remaining = booking.totalPrice - booking.paidAmount;
  if (remaining <= 0 || remaining !== amountSyp) {
    throw AppError.badRequest('قيمة جلسة Stripe لا تطابق المبلغ المتبقي على الحجز');
  }

  const result = await Booking.updateOne(
    {
      _id: booking._id,
      status: 'PENDING',
      paidAmount: booking.paidAmount,
      stripeCheckoutSessionId: sessionId,
    },
    {
      $set: {
        paidAmount: booking.totalPrice,
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        confirmedAt: new Date(),
        expiresAt: null,
      },
    },
  );

  if (result.modifiedCount === 1) {
    await emitEvent({
      type: 'booking.confirmed',
      bookingId: String(booking._id),
      bookingReference: booking.bookingReference,
      customerId: booking.customerId ? String(booking.customerId) : undefined,
      totalPrice: booking.totalPrice,
    });
    return;
  }

  const current = await Booking.findById(booking._id).lean();
  if (
    current?.status !== 'CONFIRMED' &&
    current?.status !== 'COMPLETED'
  ) {
    throw new AppError('BOOKING_NOT_CONFIRMED', 'تعذّر تأكيد الحجز بعد التحقق من Stripe');
  }
}

export const paymentsService = {
  async list(bookingId: string, actor: { id: string; role: Role }) {
    if (!isStaff(actor.role)) throw AppError.forbidden();

    const booking = await Booking.findById(parseId(bookingId, 'الحجز')).lean();
    if (!booking) throw AppError.notFound('الحجز غير موجود');

    const payments = await paymentsRepository.findByBooking(bookingId);
    return payments.map(serializePayment);
  },

  async refund(paymentId: string, input: RefundInput, actor: { id: string; role: Role }) {
    if (!isStaff(actor.role)) throw AppError.forbidden();

    const payment = await paymentsRepository.findById(parseId(paymentId, 'الدفعة').toString());
    if (!payment) throw AppError.notFound('الدفعة غير موجودة');
    if (payment.type !== 'PAYMENT') {
      throw AppError.validation('لا يمكن استرداد دفعة استرداد', [
        { field: 'paymentId', message: 'نوع الدفعة غير صالح' },
      ]);
    }

    const booking = await Booking.findById(payment.bookingId);
    if (!booking) throw AppError.notFound('الحجز غير موجود');

    const amount = input.amount ?? payment.amount;
    if (amount > payment.amount) {
      throw AppError.validation('مبلغ الاسترداد أكبر من قيمة الدفعة', [
        { field: 'amount', message: `الحد الأقصى ${payment.amount}`, max: payment.amount },
      ]);
    }

    const alreadyRefunded = await paymentsRepository.totalRefunded(String(booking._id));
    if (alreadyRefunded + amount > booking.paidAmount) {
      throw AppError.validation('مبلغ الاسترداد أكبر من المبلغ المدفوع', [
        {
          field: 'amount',
          message: `المتبقي القابل للاسترداد ${Math.max(0, booking.paidAmount - alreadyRefunded)}`,
        },
      ]);
    }

    const refund = await paymentsRepository.create({
      bookingId: booking._id,
      amount,
      method: payment.method,
      type: 'REFUND',
      parentPaymentId: payment._id,
      createdBy: actor.id,
      reason: input.reason,
    });

    booking.refundAmount = alreadyRefunded + amount;
    booking.paymentStatus = 'REFUNDED';
    await booking.save();

    return {
      refund: serializePayment(refund),
      refundAmount: booking.refundAmount,
      paymentStatus: booking.paymentStatus,
    };
  },

  async createCheckoutSession(bookingId: string, actor: { id: string; role: Role }) {
    if (!isStaff(actor.role) && actor.role !== ROLES.CUSTOMER) throw AppError.forbidden();

    const booking = await Booking.findById(parseId(bookingId, 'الحجز'));
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    if (actor.role === ROLES.CUSTOMER && String(booking.customerId) !== actor.id) {
      throw AppError.forbidden('لا تملك صلاحية الدفع لهذا الحجز');
    }

    if (booking.status !== 'PENDING') {
      throw new AppError('BOOKING_NOT_CONFIRMED', 'لا يمكن الدفع لحجز في حالته الحالية', [
        { field: 'status', message: booking.status },
      ]);
    }

    if (booking.expiresAt && booking.expiresAt.getTime() <= Date.now()) {
      throw new AppError('BOOKING_EXPIRED', 'انتهت مهلة الحجز، أعد الحجز قبل الدفع');
    }

    const remaining = booking.totalPrice - booking.paidAmount;
    if (remaining <= 0) {
      throw AppError.validation('الحجز مدفوع بالكامل مسبقاً', [
        { field: 'amount', message: 'لا يوجد مبلغ متبقٍ' },
      ]);
    }

    const amountUsdCents = usdCentsForSyp(remaining, env.STRIPE_SYP_PER_USD);
    if (amountUsdCents < 50) {
      throw AppError.validation('قيمة الحجز أقل من الحد الأدنى لقبول الدفع عبر Stripe', [
        { field: 'amount', message: 'الحد الأدنى 0.50 دولار أمريكي' },
      ]);
    }

    const stripe = stripeClient();
    const now = Math.floor(Date.now() / 1000);
    const bookingExpiresAt = booking.expiresAt
      ? Math.floor(booking.expiresAt.getTime() / 1000)
      : now + 24 * 60 * 60;
    if (bookingExpiresAt < now + 30 * 60) {
      throw new AppError('BOOKING_EXPIRED', 'بقي أقل من 30 دقيقة على انتهاء الحجز؛ أعد الحجز للدفع');
    }

    const bookingUrl = `${env.FRONTEND_URL.replace(/\/+$/, '')}/desk/bookings/${booking._id}`;
    if (booking.stripeCheckoutSessionId) {
      const previousSession = await stripe.checkout.sessions.retrieve(booking.stripeCheckoutSessionId);
      if (previousSession.status === 'open' && previousSession.url) {
        return { url: previousSession.url, sessionId: previousSession.id };
      }
      if (previousSession.status === 'complete') {
        if (previousSession.payment_status === 'paid') {
          await this.confirmStripePayment(String(booking._id), previousSession.id);
          return { url: bookingUrl, sessionId: previousSession.id };
        }
        throw AppError.badRequest('جلسة الدفع قيد المعالجة؛ انتظر تأكيد Stripe قبل إعادة المحاولة');
      }
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: { name: `حجز ${booking.bookingReference}` },
            unit_amount: amountUsdCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: String(booking._id),
        bookingReference: booking.bookingReference,
        amountSyp: String(remaining),
        amountUsdCents: String(amountUsdCents),
        sypPerUsd: String(env.STRIPE_SYP_PER_USD),
      },
      expires_at: Math.min(bookingExpiresAt, now + 24 * 60 * 60),
      success_url: `${bookingUrl}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${bookingUrl}?payment=cancelled`,
    }, {
      idempotencyKey: `booking-checkout-${booking._id}-${booking.stripeCheckoutSessionId ?? 'initial'}-${amountUsdCents}`,
    });

    if (!session.url) throw AppError.badRequest('تعذّر إنشاء رابط دفع Stripe');
    booking.stripeCheckoutSessionId = session.id;
    await booking.save();
    return { url: session.url, sessionId: session.id };
  },

  async confirmStripePayment(
    bookingId: string,
    sessionId: string,
    actor?: { id: string; role: Role },
  ) {
    const booking = await Booking.findById(parseId(bookingId, 'الحجز'));
    if (!booking) throw AppError.notFound('الحجز غير موجود');
    if (
      actor &&
      actor.role === ROLES.CUSTOMER &&
      String(booking.customerId) !== actor.id
    ) {
      throw AppError.forbidden('لا تملك صلاحية تأكيد الدفع لهذا الحجز');
    }

    const stripe = stripeClient();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const existingPayment = await paymentsRepository.findByProviderReference(session.id);
    const amountSyp = existingPayment?.amount ?? booking.totalPrice - booking.paidAmount;
    if (
      booking.stripeCheckoutSessionId !== session.id ||
      !isPaidCheckoutForBooking(session, {
        sessionId,
        bookingId: String(booking._id),
        bookingReference: booking.bookingReference,
        amountSyp,
      })
    ) {
      throw AppError.badRequest('Stripe لم يؤكد دفع هذا الحجز بالمبلغ الصحيح');
    }

    if (existingPayment) {
      if (String(existingPayment.bookingId) !== String(booking._id)) {
        throw AppError.badRequest('جلسة Stripe مرتبطة ببيانات دفع مختلفة');
      }
      await confirmBookingFromStripePayment(booking, existingPayment.amount, session.id);
      return bookingSummary(booking._id);
    }

    if (booking.status !== 'PENDING') {
      throw new AppError('BOOKING_NOT_CONFIRMED', 'لا يمكن تأكيد حجز في حالته الحالية', [
        { field: 'status', message: booking.status },
      ]);
    }

    if (booking.expiresAt && booking.expiresAt.getTime() <= Date.now()) {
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
      throw new AppError('BOOKING_EXPIRED', 'انتهت مهلة الدفع');
    }

    const remaining = booking.totalPrice - booking.paidAmount;
    if (remaining <= 0) {
      throw AppError.badRequest('قيمة جلسة Stripe لا تطابق المبلغ المتبقي على الحجز');
    }

    let payment;
    try {
      payment = await paymentsRepository.create({
        bookingId: booking._id,
        amount: remaining,
        method: 'STRIPE',
        type: 'PAYMENT',
        providerReference: session.id,
      });
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      payment = await paymentsRepository.findByProviderReference(session.id);
      if (
        !payment ||
        String(payment.bookingId) !== String(booking._id) ||
        payment.amount !== remaining
      ) {
        throw error;
      }
    }

    await confirmBookingFromStripePayment(booking, payment.amount, session.id);

    return bookingSummary(booking._id);
  },

  async handleStripeWebhook(rawBody: Buffer, signature: string) {
    if (!env.STRIPE_WEBHOOK_SECRET) {
      throw AppError.badRequest('Stripe webhook secret مفقود');
    }
    const stripe = stripeClient();
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch {
      throw AppError.badRequest('توقيع Webhook غير صالح');
    }

    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded'
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;
      if (bookingId && session.payment_status === 'paid') {
        await this.confirmStripePayment(bookingId, session.id);
      }
    }

    return { received: true };
  },
};
