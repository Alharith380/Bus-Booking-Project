/* Serializers — تحويل مستندات Mongoose إلى الشكل المتفق عليه في العقد */

function iso(value: unknown): string | undefined {
  return value instanceof Date ? value.toISOString() : undefined;
}

export function serializeUser(user: any) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    phone: user.phone,
    ...(user.email ? { email: user.email } : {}),
    role: user.role,
    ...(typeof user.isActive === 'boolean' ? { isActive: user.isActive } : {}),
    ...(user.createdAt ? { createdAt: iso(user.createdAt) } : {}),
  };
}

export function serializeCity(city: any) {
  return {
    id: String(city._id),
    name: city.name,
    code: city.code,
    isActive: city.isActive,
  };
}

export function serializeRoute(route: any) {
  return {
    id: String(route._id),
    originCityId: String(route.originCityId?._id ?? route.originCityId),
    destinationCityId: String(route.destinationCityId?._id ?? route.destinationCityId),
    ...(route.description ? { description: route.description } : {}),
    isActive: route.isActive,
    ...(route.originCityId?.name
      ? { origin: serializeCity(route.originCityId) }
      : {}),
    ...(route.destinationCityId?.name
      ? { destination: serializeCity(route.destinationCityId) }
      : {}),
  };
}

export function serializeBusType(busType: any) {
  return {
    id: String(busType._id),
    name: busType.name,
    ...(busType.description ? { description: busType.description } : {}),
    isActive: busType.isActive,
  };
}

export function serializeSeat(seat: any) {
  return {
    id: String(seat._id),
    seatNumber: seat.seatNumber,
    rowNumber: seat.rowNumber,
    columnPosition: seat.columnPosition,
    seatType: seat.seatType,
    isActive: seat.isActive,
  };
}

export function serializeSeatLayout(layout: any, includeSeats = true) {
  return {
    id: String(layout._id),
    name: layout.name,
    busTypeId: String(layout.busTypeId?._id ?? layout.busTypeId),
    pattern: layout.pattern,
    rows: layout.rows,
    lastRowExtraSeats: layout.lastRowExtraSeats,
    totalSeats: layout.totalSeats,
    ...(includeSeats ? { seats: (layout.seats ?? []).map(serializeSeat) } : {}),
  };
}

export function serializeBus(bus: any) {
  return {
    id: String(bus._id),
    busTypeId: String(bus.busTypeId?._id ?? bus.busTypeId),
    seatLayoutId: String(bus.seatLayoutId?._id ?? bus.seatLayoutId),
    plateNumber: bus.plateNumber,
    busName: bus.busName,
    status: bus.status,
    ...(bus.busTypeId?.name ? { busType: serializeBusType(bus.busTypeId) } : {}),
    ...(bus.seatLayoutId?.name
      ? {
          seatLayout: {
            id: String(bus.seatLayoutId._id),
            name: bus.seatLayoutId.name,
            totalSeats: bus.seatLayoutId.totalSeats,
          },
        }
      : {}),
  };
}

export function serializeDriver(driver: any) {
  return {
    id: String(driver._id),
    fullName: driver.fullName,
    phone: driver.phone,
    ...(driver.licenseNumber ? { licenseNumber: driver.licenseNumber } : {}),
    crewType: driver.crewType,
    isActive: driver.isActive,
  };
}

export function serializeSchedule(schedule: any) {
  return {
    id: String(schedule._id),
    routeId: String(schedule.routeId?._id ?? schedule.routeId),
    busId: String(schedule.busId?._id ?? schedule.busId),
    departureTime: schedule.departureTime,
    durationMinutes: schedule.durationMinutes,
    recurrenceRule: {
      type: schedule.recurrenceRule.type,
      ...(schedule.recurrenceRule.daysOfWeek?.length
        ? { daysOfWeek: schedule.recurrenceRule.daysOfWeek }
        : {}),
      ...(schedule.recurrenceRule.daysOfMonth?.length
        ? { daysOfMonth: schedule.recurrenceRule.daysOfMonth }
        : {}),
    },
    startDate: iso(schedule.startDate),
    endDate: iso(schedule.endDate),
    price: schedule.price,
    isActive: schedule.isActive,
    ...(schedule.driverId ? { driverId: String(schedule.driverId?._id ?? schedule.driverId) } : {}),
    ...(schedule.assistantId
      ? { assistantId: String(schedule.assistantId?._id ?? schedule.assistantId) }
      : {}),
  };
}

export function serializeTrip(trip: any, extras: {
  availableSeats: number;
  totalSeats: number;
  includeCrew?: boolean;
}) {
  const route = trip.routeId;
  const bus = trip.busId;
  const busType = bus?.busTypeId;

  return {
    id: String(trip._id),
    status: trip.status,
    origin: route?.originCityId
      ? { id: String(route.originCityId._id ?? route.originCityId), name: route.originCityId.name }
      : undefined,
    destination: route?.destinationCityId
      ? {
          id: String(route.destinationCityId._id ?? route.destinationCityId),
          name: route.destinationCityId.name,
        }
      : undefined,
    departureDateTime: iso(trip.departureDateTime),
    arrivalDateTime: iso(trip.arrivalDateTime),
    price: trip.price,
    bus: {
      busName: bus?.busName,
      busType: busType?.name,
    },
    availableSeats: extras.availableSeats,
    totalSeats: extras.totalSeats,
    routeId: route?._id ? String(route._id) : String(trip.routeId),
    busId: bus?._id ? String(bus._id) : String(trip.busId),
    ...(extras.includeCrew && trip.driverId?.fullName
      ? { driver: { id: String(trip.driverId._id), fullName: trip.driverId.fullName } }
      : {}),
    ...(extras.includeCrew && trip.assistantId?.fullName
      ? { assistant: { id: String(trip.assistantId._id), fullName: trip.assistantId.fullName } }
      : {}),
  };
}

export function serializeBookingSummary(booking: any, trip?: any) {
  return {
    id: String(booking._id),
    bookingReference: booking.bookingReference,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    totalPrice: booking.totalPrice,
    ...(booking.expiresAt ? { expiresAt: iso(booking.expiresAt) } : {}),
    ...(booking.createdAt ? { createdAt: iso(booking.createdAt) } : {}),
    ...(trip
      ? {
          trip: {
            id: String(trip._id),
            origin: trip.routeId?.originCityId?.name,
            destination: trip.routeId?.destinationCityId?.name,
            departureDateTime: iso(trip.departureDateTime),
          },
        }
      : {}),
    seats: (booking.seats ?? []).map((seat: any) => ({
      seatNumber: seat.seatNumber,
      passengerName: seat.passengerName,
      seatPrice: seat.seatPrice,
    })),
  };
}

export function serializeBookingDetail(booking: any, trip?: any) {
  return {
    ...serializeBookingSummary(booking, trip),
    ...(booking.customerId ? { customerId: String(booking.customerId?._id ?? booking.customerId) } : {}),
    ...(booking.cancellationReason ? { cancellationReason: booking.cancellationReason } : {}),
    passengers: (booking.seats ?? []).map((seat: any) => ({
      seatId: String(seat.seatId),
      seatNumber: seat.seatNumber,
      passengerName: seat.passengerName,
      ...(seat.passengerPhone ? { passengerPhone: seat.passengerPhone } : {}),
      ...(seat.passengerDocument ? { passengerDocument: seat.passengerDocument } : {}),
      seatPrice: seat.seatPrice,
      boardingStatus: seat.boardingStatus,
      ...(seat.boardedAt ? { boardedAt: iso(seat.boardedAt) } : {}),
    })),
  };
}

export function serializePayment(payment: any) {
  return {
    id: String(payment._id),
    bookingId: String(payment.bookingId?._id ?? payment.bookingId),
    amount: payment.amount,
    method: payment.method,
    type: payment.type,
    ...(payment.parentPaymentId
      ? { parentPaymentId: String(payment.parentPaymentId?._id ?? payment.parentPaymentId) }
      : {}),
    ...(payment.createdBy?._id
      ? {
          createdBy: {
            id: String(payment.createdBy._id),
            fullName: payment.createdBy.fullName,
          },
        }
      : {}),
    ...(payment.reason ? { reason: payment.reason } : {}),
    createdAt: iso(payment.createdAt),
  };
}

export function serializeNotification(notification: any) {
  return {
    id: String(notification._id),
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    createdAt: iso(notification.createdAt),
  };
}

export function serializeAuditLog(log: any) {
  return {
    id: String(log._id),
    action: log.action,
    entityType: log.entityType,
    ...(log.entityId ? { entityId: log.entityId } : {}),
    ...(log.userId?._id
      ? { user: { id: String(log.userId._id), fullName: log.userId.fullName } }
      : {}),
    ...(log.meta ? { meta: log.meta } : {}),
    createdAt: iso(log.createdAt),
  };
}
