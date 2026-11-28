import { connectDb, disconnectDb } from "./config/db";
import { env } from "./config/env";
import { ROLES } from "./common/constants/roles";
import { generateSeats } from "./common/seat-layout/generator";
import { SEAT_TEMPLATES } from "./common/seat-layout/templates";
import {
  AuditLog,
  Booking,
  Bus,
  BusType,
  City,
  Driver,
  Hold,
  Notification,
  Payment,
  Route,
  Schedule,
  SeatLayout,
  SeatReservation,
  Trip,
  User,
} from "./models";

const CITIES = [
  { name: "دمشق", code: "DAM" },
  { name: "حلب", code: "ALP" },
  { name: "حمص", code: "HOM" },
  { name: "حماة", code: "HAM" },
  { name: "اللاذقية", code: "LTK" },
  { name: "طرطوس", code: "TAR" },
];

const DRIVERS = [
  {
    fullName: "أحمد الشهاب",
    phone: "0933000001",
    licenseNumber: "DL-1001",
    crewType: "DRIVER" as const,
  },
  {
    fullName: "محمود الرجاء",
    phone: "0933000002",
    licenseNumber: "DL-1002",
    crewType: "DRIVER" as const,
  },
  {
    fullName: "خالد الحسن",
    phone: "0933000003",
    licenseNumber: "DL-1003",
    crewType: "DRIVER" as const,
  },
  {
    fullName: "يوسف نزار",
    phone: "0933000004",
    licenseNumber: "DL-1004",
    crewType: "DRIVER" as const,
  },
  {
    fullName: "رامي أنور",
    phone: "0933000005",
    licenseNumber: "DL-1005",
    crewType: "ASSISTANT" as const,
  },
  {
    fullName: "سامي مراد",
    phone: "0933000006",
    licenseNumber: "DL-1006",
    crewType: "ASSISTANT" as const,
  },
];

const DEMO_USERS = [
  {
    fullName: "ليلى أحمد",
    phone: "0944000001",
    email: "receptionist1@example.com",
    password: "Demo@1234",
    role: ROLES.RECEPTIONIST,
  },
  {
    fullName: "فادي حسام",
    phone: "0944000002",
    email: "supervisor1@example.com",
    password: "Demo@1234",
    role: ROLES.SUPERVISOR,
  },
  {
    fullName: "نور حداد",
    phone: "0944000003",
    email: "customer1@example.com",
    password: "Demo@1234",
    role: ROLES.CUSTOMER,
  },
  {
    fullName: "سارة القاضي",
    phone: "0944000004",
    email: "customer2@example.com",
    password: "Demo@1234",
    role: ROLES.CUSTOMER,
  },
  {
    fullName: "عمر ديب",
    phone: "0944000005",
    email: "customer3@example.com",
    password: "Demo@1234",
    role: ROLES.CUSTOMER,
  },
];

async function seedAdmin() {
  let admin = await User.findOne({ phone: env.ADMIN_PHONE });
  if (!admin) {
    admin = await User.create({
      fullName: env.ADMIN_FULL_NAME,
      phone: env.ADMIN_PHONE,
      password: env.ADMIN_PASSWORD,
      role: ROLES.ADMIN,
      isActive: true,
    });
    console.log(`[seed] admin created: ${admin.phone}`);
  }
  return admin;
}

async function seedUsers(): Promise<any[]> {
  const users: any[] = [];
  for (const input of DEMO_USERS) {
    let user = await User.findOne({ phone: input.phone });
    if (!user) {
      user = await User.create({ ...input, isActive: true });
      console.log(`[seed] user created: ${user.fullName}`);
    }
    users.push(user);
  }
  return users;
}

async function seedCities(): Promise<(typeof City.prototype)[]> {
  const result: any[] = [];
  for (const city of CITIES) {
    let item = await City.findOne({ code: city.code });
    if (!item) item = await City.create({ ...city, isActive: true });
    result.push(item);
  }
  return result;
}

async function seedBusTypesAndLayouts(): Promise<Map<string, any>> {
  const busTypeByName = new Map<string, any>();
  const names = [
    ...new Set(SEAT_TEMPLATES.map((template) => template.busTypeName)),
  ];

  for (const name of names) {
    let busType = await BusType.findOne({ name });
    if (!busType)
      busType = await BusType.create({
        name,
        description: `نوع ${name}`,
        isActive: true,
      });
    busTypeByName.set(name, busType);
  }

  for (const template of SEAT_TEMPLATES) {
    const busType = busTypeByName.get(template.busTypeName)!;
    let layout = await SeatLayout.findOne({
      name: template.name,
      busTypeId: busType._id,
    });
    if (!layout) {
      const seats = generateSeats(
        template.pattern,
        template.rows,
        template.lastRowExtraSeats,
      );
      layout = await SeatLayout.create({
        busTypeId: busType._id,
        name: template.name,
        pattern: template.pattern,
        rows: template.rows,
        lastRowExtraSeats: template.lastRowExtraSeats,
        totalSeats: seats.length,
        seats,
      });
    }
  }
  return busTypeByName;
}

async function seedBuses(busTypeByName: Map<string, any>): Promise<any[]> {
  const buses: any[] = [];
  for (let index = 0; index < SEAT_TEMPLATES.length; index += 1) {
    const template = SEAT_TEMPLATES[index];
    const busType = busTypeByName.get(template.busTypeName)!;
    const layout = await SeatLayout.findOne({
      name: template.name,
      busTypeId: busType._id,
    });
    if (!layout) continue;

    const plateNumber = `BUS-${String(index + 1).padStart(3, "0")}`;
    let bus = await Bus.findOne({ plateNumber });
    if (!bus) {
      bus = await Bus.create({
        busTypeId: busType._id,
        seatLayoutId: layout._id,
        plateNumber,
        busName: `${template.busTypeName} ${index + 1}`,
        status: [
          "ACTIVE",
          "ACTIVE",
          "MAINTENANCE",
          "ACTIVE",
          "INACTIVE",
          "ACTIVE",
        ][index],
      });
    }
    buses.push(bus);
  }
  return buses;
}

async function seedDrivers(): Promise<any[]> {
  const result: any[] = [];
  for (const input of DRIVERS) {
    let driver = await Driver.findOne({ phone: input.phone });
    if (!driver) driver = await Driver.create({ ...input, isActive: true });
    result.push(driver);
  }
  return result;
}

async function seedRoutes(cities: any[]): Promise<any[]> {
  const routes: any[] = [];
  for (let i = 0; i < 6; i += 1) {
    const origin = cities[i % cities.length];
    const destination = cities[(i + 1) % cities.length];
    let route = await Route.findOne({
      originCityId: origin._id,
      destinationCityId: destination._id,
    });
    if (!route) {
      route = await Route.create({
        originCityId: origin._id,
        destinationCityId: destination._id,
        description: `خط ${origin.name} - ${destination.name}`,
        isActive: i !== 5,
      });
    }
    routes.push(route);
  }
  return routes;
}

async function seedSchedules(
  routes: any[],
  buses: any[],
  drivers: any[],
): Promise<any[]> {
  const schedules: any[] = [];
  const recurrence = [
    { type: "DAILY" as const },
    { type: "WEEKLY" as const, daysOfWeek: [0, 2, 4] },
    { type: "DAILY" as const },
    { type: "WEEKLY" as const, daysOfWeek: [1, 3, 5] },
    { type: "MONTHLY" as const, daysOfMonth: [1, 15] },
    { type: "DAILY" as const },
  ];
  const times = ["06:30", "08:00", "10:15", "12:30", "14:45", "18:00"];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 6);

  for (let i = 0; i < 6; i += 1) {
    let schedule = await Schedule.findOne({
      routeId: routes[i]._id,
      busId: buses[i]._id,
      departureTime: times[i],
    });
    if (!schedule) {
      schedule = await Schedule.create({
        routeId: routes[i]._id,
        busId: buses[i]._id,
        departureTime: times[i],
        durationMinutes: [210, 180, 150, 240, 270, 120][i],
        recurrenceRule: recurrence[i],
        startDate: start,
        endDate: end,
        price: [25000, 30000, 22000, 45000, 40000, 18000][i],
        driverId: drivers[i]._id,
        assistantId: i < 4 ? drivers[(i + 4) % drivers.length]._id : null,
        isActive: i !== 5,
      });
    }
    schedules.push(schedule);
  }
  return schedules;
}

async function seedTrips(
  routes: any[],
  buses: any[],
  schedules: any[],
  drivers: any[],
  admin: any,
): Promise<any[]> {
  const trips: any[] = [];
  for (let i = 0; i < 6; i += 1) {
    const departure = new Date();
    departure.setMilliseconds(0);
    departure.setSeconds(0);
    departure.setMinutes(
      i === 0
        ? 30
        : i === 1
          ? 0
          : i === 2
            ? 15
            : i === 3
              ? 30
              : i === 4
                ? 45
                : 0,
    );
    departure.setHours([6, 8, 10, 12, 14, 18][i]);
    if (i === 0) departure.setDate(departure.getDate() - 2);
    else departure.setDate(departure.getDate() + i);

    const arrival = new Date(departure);
    arrival.setMinutes(
      arrival.getMinutes() + [210, 180, 150, 240, 270, 120][i],
    );

    let trip = await Trip.findOne({
      routeId: routes[i]._id,
      busId: buses[i]._id,
      departureDateTime: departure,
    });
    if (!trip) {
      trip = await Trip.create({
        routeId: routes[i]._id,
        busId: buses[i]._id,
        departureDateTime: departure,
        arrivalDateTime: arrival,
        price: [25000, 30000, 22000, 45000, 40000, 18000][i],
        driverId: drivers[i]._id,
        assistantId: i < 4 ? drivers[(i + 4) % drivers.length]._id : null,
        status: i === 0 ? "COMPLETED" : i === 5 ? "CANCELLED" : "SCHEDULED",
        scheduleId: schedules[i]._id,
        createdBy: admin._id,
        cancellationReason: i === 5 ? "إلغاء تجريبي للصيانة" : undefined,
      });
    }
    trips.push(trip);
  }
  return trips;
}

async function seedHolds(trips: any[], users: any[]): Promise<any[]> {
  const holds: any[] = [];
  for (let i = 0; i < 6; i += 1) {
    const trip = trips[i % 3];
    const bus = await Bus.findById(trip.busId);
    const layout = await SeatLayout.findById(bus!.seatLayoutId);
    const seat = layout!.seats[i % layout!.seats.length];
    const expiresAt = new Date(
      Date.now() + (i % 2 === 0 ? 30 : -30) * 60 * 1000,
    );

    let hold = await Hold.findOne({
      tripId: trip._id,
      seatIds: seat._id,
      userId: users[i % users.length]._id,
    });
    if (!hold) {
      hold = await Hold.create({
        tripId: trip._id,
        seatIds: [seat._id],
        userId: users[i % users.length]._id,
        status: i < 4 ? "ACTIVE" : i === 4 ? "EXPIRED" : "RELEASED",
        expiresAt,
      });
    }

    if (hold.status === "ACTIVE") {
      await SeatReservation.updateOne(
        { tripId: trip._id, seatId: seat._id },
        {
          $setOnInsert: {
            tripId: trip._id,
            seatId: seat._id,
            type: "HOLD",
            refId: hold._id,
            userId: users[i % users.length]._id,
            active: true,
          },
        },
        { upsert: true },
      );
    }
    holds.push(hold);
  }
  return holds;
}

async function seedBookings(
  trips: any[],
  users: any[],
  admin: any,
): Promise<any[]> {
  const bookings: any[] = [];
  const statuses = [
    "CONFIRMED",
    "CONFIRMED",
    "PENDING",
    "CANCELLED",
    "COMPLETED",
    "EXPIRED",
  ] as const;
  const paymentStatuses = [
    "PAID",
    "PAID",
    "UNPAID",
    "REFUNDED",
    "PAID",
    "UNPAID",
  ] as const;

  for (let i = 0; i < 6; i += 1) {
    const bookingTrip = trips[i];
    const bus = await Bus.findById(bookingTrip.busId);
    const layout = await SeatLayout.findById(bus!.seatLayoutId);
    const seat = layout!.seats[i];
    const reference = `BK-DEMO${i + 1}`;

    let booking = await Booking.findOne({ bookingReference: reference });
    if (!booking) {
      booking = await Booking.create({
        bookingReference: reference,
        tripId: bookingTrip._id,
        customerId: users[(i + 2) % users.length]._id,
        createdBy: i % 2 === 0 ? admin._id : users[0]._id,
        status: statuses[i],
        paymentStatus: paymentStatuses[i],
        totalPrice: bookingTrip.price,
        paidAmount: paymentStatuses[i] === "PAID" ? bookingTrip.price : 0,
        refundAmount: paymentStatuses[i] === "REFUNDED" ? bookingTrip.price : 0,
        expiresAt:
          statuses[i] === "PENDING"
            ? new Date(Date.now() + 120 * 60 * 1000)
            : null,
        seats: [
          {
            seatId: seat._id,
            seatNumber: seat.seatNumber,
            passengerName: [
              "نور حداد",
              "سارة القاضي",
              "عمر ديب",
              "لين الحلاق",
              "طارق ناصر",
              "مريم سليم",
            ][i],
            passengerPhone: `095500000${i + 1}`,
            passengerDocument: `DOC-${1000 + i}`,
            seatPrice: bookingTrip.price,
            boardingStatus: i === 4 ? "BOARDED" : "NOT_BOARDED",
            boardedAt: i === 4 ? new Date() : null,
            boardedBy: i === 4 ? users[1]._id : null,
          },
        ],
        confirmedAt:
          statuses[i] === "CONFIRMED" || statuses[i] === "COMPLETED"
            ? new Date()
            : null,
      });
    }

    await SeatReservation.updateOne(
      { tripId: bookingTrip._id, seatId: seat._id },
      {
        $setOnInsert: {
          tripId: bookingTrip._id,
          seatId: seat._id,
          type: "BOOKING",
          refId: booking._id,
          userId: booking.customerId,
          active:
            booking.status === "CONFIRMED" ||
            booking.status === "PENDING" ||
            booking.status === "COMPLETED",
        },
      },
      { upsert: true },
    );
    bookings.push(booking);
  }
  return bookings;
}

async function seedPayments(
  bookings: any[],
  users: any[],
  admin: any,
): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    const booking = bookings[i];
    const providerReference = i % 2 === 0 ? `ch_demo_${1001 + i}` : null;
    const existing = await Payment.findOne({
      bookingId: booking._id,
      type: i === 5 ? "REFUND" : "PAYMENT",
    });
    if (!existing) {
      await Payment.create({
        bookingId: booking._id,
        amount:
          i === 5
            ? booking.refundAmount || 10000
            : i % 2 === 0
              ? 10000
              : booking.totalPrice,
        method: i % 2 === 0 ? "STRIPE" : "CASH",
        type: i === 5 ? "REFUND" : "PAYMENT",
        createdBy: i % 2 === 0 ? admin._id : users[0]._id,
        reason: i === 5 ? "إلغاء الحجز بعد طلب العميل" : undefined,
        providerReference,
      });
    }
  }
}

async function seedNotifications(bookings: any[], users: any[]): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    const booking = bookings[i];
    const existing = await Notification.findOne({
      userId: booking.customerId,
      title: `تحديث الحجز ${booking.bookingReference}`,
    });
    if (!existing) {
      await Notification.create({
        userId: booking.customerId,
        title: `تحديث الحجز ${booking.bookingReference}`,
        message: [
          "تم تأكيد حجزك",
          "تم استلام الدفع",
          "بانتظار إتمام الدفع",
          "تم إلغاء الحجز",
          "رحلتك جاهزة للركوب",
          "انتهت صلاحية الحجز",
        ][i],
        isRead: i % 2 === 0,
        meta: {
          bookingId: booking._id,
          bookingReference: booking.bookingReference,
        },
      });
    }
  }
}

async function seedAuditLogs(
  users: any[],
  admin: any,
  bookings: any[],
): Promise<void> {
  const actions = [
    "USER_LOGIN",
    "CREATE_BOOKING",
    "UPDATE_BOOKING",
    "CANCEL_BOOKING",
    "CREATE_PAYMENT",
    "VIEW_REPORT",
  ];
  const entityTypes = [
    "User",
    "Booking",
    "Booking",
    "Booking",
    "Payment",
    "Audit",
  ];
  for (let i = 0; i < 6; i += 1) {
    const existing = await AuditLog.findOne({
      action: actions[i],
      entityType: entityTypes[i],
    });
    if (!existing) {
      await AuditLog.create({
        userId: i === 0 ? users[2]._id : i % 2 === 0 ? admin._id : users[0]._id,
        action: actions[i],
        entityType: entityTypes[i],
        entityId:
          i < 5
            ? String(bookings[Math.min(i - 1, 5)]?._id ?? bookings[0]._id)
            : null,
        meta: { seed: true, sequence: i + 1 },
        ip: `192.168.1.${20 + i}`,
        userAgent: `SeedBrowser/${i + 1}`,
      });
    }
  }
}

async function main(): Promise<void> {
  await connectDb();

  const admin = await seedAdmin();
  const users = await seedUsers();
  const cities = await seedCities();
  const busTypeByName = await seedBusTypesAndLayouts();
  const buses = await seedBuses(busTypeByName);
  const drivers = await seedDrivers();
  const routes = await seedRoutes(cities);
  const schedules = await seedSchedules(routes, buses, drivers);
  const trips = await seedTrips(routes, buses, schedules, drivers, admin);
  await seedHolds(trips, [admin, ...users]);
  const bookings = await seedBookings(trips, [admin, ...users], admin);
  await seedPayments(bookings, [admin, ...users], admin);
  await seedNotifications(bookings, [admin, ...users]);
  await seedAuditLogs([admin, ...users], admin, bookings);

  console.log(
    "[seed] complete: 6 integrated records seeded for the demo collections",
  );
  await disconnectDb();
}

main().catch((error) => {
  console.error("[seed] failed", error);
  process.exit(1);
});
