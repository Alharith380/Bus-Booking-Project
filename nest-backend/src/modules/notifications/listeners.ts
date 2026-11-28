import { onEvent } from '../../common/events/event-bus';
import { Booking } from '../../models/booking.model';
import { notificationsRepository } from './repository';

let registered = false;

function formatDateTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

export function registerNotificationListeners(): void {
  if (registered) return;
  registered = true;

  onEvent('booking.confirmed', async (event) => {
    if (!event.customerId) return;
    await notificationsRepository.create({
      userId: event.customerId,
      title: 'تم تأكيد حجزك',
      message: `رقم الحجز ${event.bookingReference} — تم استلام الدفع بالكامل.`,
      meta: { bookingId: event.bookingId, bookingReference: event.bookingReference },
    });
  });

  onEvent('booking.cancelled', async (event) => {
    if (!event.customerId) return;
    await notificationsRepository.create({
      userId: event.customerId,
      title: 'تم إلغاء حجزك',
      message: `رقم الحجز ${event.bookingReference} — السبب: ${event.reason}.`,
      meta: { bookingId: event.bookingId, bookingReference: event.bookingReference },
    });
  });

  onEvent('booking.expired', async (event) => {
    if (!event.customerId) return;
    await notificationsRepository.create({
      userId: event.customerId,
      title: 'انتهت مهلة الدفع',
      message: `رقم الحجز ${event.bookingReference} — تم تحرير المقاعد.`,
      meta: { bookingId: event.bookingId, bookingReference: event.bookingReference },
    });
  });

  onEvent('trip.timeChanged', async (event) => {
    const bookings = await Booking.find({
      tripId: event.tripId,
      status: { $in: ['PENDING', 'CONFIRMED'] },
      customerId: { $ne: null },
    })
      .select('customerId')
      .lean();

    const customerIds = [...new Set(bookings.map((booking) => String(booking.customerId)))];
    await notificationsRepository.createMany(
      customerIds.map((customerId) => ({
        userId: customerId,
        title: 'تم تغيير موعد رحلتك',
        message: `تم تعديل موعد الانطلاق إلى ${formatDateTime(event.departureDateTime)}.`,
        meta: { tripId: event.tripId, departureDateTime: formatDateTime(event.departureDateTime) },
      })),
    );
  });

  onEvent('trip.cancelled', async (event) => {
    await notificationsRepository.createMany(
      [...new Set(event.customerIds)].map((customerId) => ({
        userId: customerId,
        title: 'تم إلغاء الرحلة',
        message: `تم إلغاء الرحلة — السبب: ${event.reason}. يرجى مراجعة الاستقبال.`,
        meta: { tripId: event.tripId, reason: event.reason },
      })),
    );
  });
}