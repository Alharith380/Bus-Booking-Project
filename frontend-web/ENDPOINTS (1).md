# عقد الـ API: نظام حجز البولمانات

هذا الملف هو **المرجع الوحيد** بين الباك (Express) وواجهات الويب (Next.js) وتطبيق الموبايل (React Native).
أي تغيير على أي endpoint يتم هنا أولاً ثم يُبلَّغ الفريق، ولا يُغيَّر في الكود قبل ذلك.

---

## 1. قواعد عامة

- **Base URL:** `/api/v1`
- **الصيغة:** JSON فقط، والترميز UTF-8.
- **المصادقة:** JWT في الترويسة `Authorization: Bearer <token>`.
- **التواريخ:** بصيغة ISO 8601 بتوقيت UTC، مثل `2026-11-10T05:00:00.000Z`.
- **المعرّفات:** `id` نصي (MongoDB ObjectId).
- **الأسعار:** أرقام صحيحة بالليرة السورية، بلا فواصل عشرية.
- **الصفحات:** القوائم الطويلة تقبل `?page=1&limit=20` وتعيد `meta`.

### شكل الاستجابة الناجحة
```json
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 20, "total": 134 } }
```
`meta` موجودة في القوائم فقط.

### شكل الخطأ
```json
{ "success": false, "error": { "code": "SEAT_ALREADY_BOOKED", "message": "المقعد 7 محجوز", "details": [] } }
```

### رموز الأخطاء
| HTTP | code | المعنى |
|---|---|---|
| 400 | `BAD_REQUEST` | طلب غير مفهوم |
| 401 | `UNAUTHORIZED` | غير مسجّل دخول أو التوكن منتهٍ |
| 403 | `FORBIDDEN` | الدور لا يملك الصلاحية |
| 404 | `NOT_FOUND` | العنصر غير موجود |
| 409 | `SEAT_ALREADY_BOOKED` | المقعد محجوز أو محتجز لغيرك |
| 409 | `BUS_CONFLICT` | البولمان مشغول برحلة متداخلة |
| 409 | `DUPLICATE_TRIP` | رحلة مكررة (نفس المسار والبولمان والموعد) |
| 409 | `PHONE_EXISTS` | رقم الهاتف مسجّل مسبقاً |
| 409 | `DRIVER_CONFLICT` | السائق أو المساعد مشغول برحلة متداخلة |
| 409 | `ALREADY_BOARDED` | الراكب صعد مسبقاً (المقاعد في `details`) |
| 409 | `WRONG_TRIP` | التذكرة لرحلة غير الرحلة الحالية |
| 410 | `HOLD_EXPIRED` | انتهت مهلة الاحتجاز المؤقت |
| 410 | `BOOKING_EXPIRED` | انتهت مهلة الدفع |
| 422 | `VALIDATION_ERROR` | بيانات ناقصة أو خاطئة، والتفاصيل في `details` |
| 422 | `CANCEL_NOT_ALLOWED` | لا يسمح بإلغاء الحجز في حالته أو وقته الحاليين |
| 422 | `INVALID_TICKET` | رمز التذكرة تالف أو غير صحيح التوقيع |
| 422 | `BOOKING_NOT_CONFIRMED` | الحجز غير مؤكد (بانتظار الدفع أو ملغى أو منتهٍ)، وحالته في `details` |

### القيم الثابتة (Enums)
| الاسم | القيم |
|---|---|
| `role` | `CUSTOMER` `RECEPTIONIST` `ADMIN` `SUPERVISOR` |
| `BusStatus` | `ACTIVE` `MAINTENANCE` `INACTIVE` |
| `TripStatus` | `SCHEDULED` `CANCELLED` `COMPLETED` |
| `BookingStatus` | `PENDING` `CONFIRMED` `CANCELLED` `EXPIRED` `COMPLETED` |
| `PaymentStatus` | `UNPAID` `PAID` `PARTIALLY_PAID` `REFUNDED` |
| `PaymentMethod` | `CASH` |
| `HoldStatus` | `ACTIVE` `RELEASED` `EXPIRED` `CONVERTED` |
| `SeatType` | `NORMAL` `VIP` |
| `ColumnPosition` | `LEFT_WINDOW` `LEFT_INNER` `AISLE` `RIGHT_INNER` `RIGHT_WINDOW` |
| `SeatState` (في توفر المقاعد) | `AVAILABLE` `HELD` `BOOKED` |
| `CrewType` | `DRIVER` `ASSISTANT` |
| `BoardingStatus` | `NOT_BOARDED` `BOARDED` |

### إعدادات تُحدَّد مع صاحب الشركة (قيم مبدئية)
- مدة الاحتجاز المؤقت للمقعد: **10 دقائق**.
- مهلة الدفع لحجز بانتظار الدفع: **تُحدَّد** (الاقتراح: ساعتان، أو قبل الرحلة بثلاث ساعات أيهما أقرب).
- سياسة الاسترداد: **تُحدَّد** (الاقتراح: كامل قبل 24 ساعة، نصف قبل 6 ساعات، لا استرداد بعدها).

---

## 2. المصادقة والحساب `/auth`

| Method | Path | من يستخدمه | الوصف |
|---|---|---|---|
| POST | `/auth/register` | عام | تسجيل زبون جديد |
| POST | `/auth/login` | عام | تسجيل الدخول لكل الأدوار |
| GET | `/auth/me` | الكل | بيانات المستخدم الحالي |
| PATCH | `/auth/me` | الكل | تعديل الملف الشخصي |
| POST | `/auth/change-password` | الكل | تغيير كلمة السر |

**POST `/auth/register`**
```json
// الطلب
{ "fullName": "أحمد علي", "phone": "0933123456", "email": "a@example.com", "password": "******" }
// الاستجابة data
{ "user": { "id": "..", "fullName": "أحمد علي", "phone": "0933123456", "role": "CUSTOMER" }, "token": "jwt" }
```
`email` اختياري. الأخطاء: `PHONE_EXISTS`, `VALIDATION_ERROR`.

**POST `/auth/login`**
```json
{ "phone": "0933123456", "password": "******" }
```
الاستجابة نفس شكل التسجيل. حساب معطّل يعيد `FORBIDDEN`.

> تسجيل الخروج يتم في الواجهة بحذف التوكن، فلا endpoint له.

---

## 3. المستخدمون `/users` (مدير)

| Method | Path | الدور | الوصف |
|---|---|---|---|
| GET | `/users?role=&q=&isActive=` | ADMIN | قائمة المستخدمين مع بحث |
| POST | `/users` | ADMIN | إضافة موظف استقبال أو مدير أو مشرف رحلة |
| GET | `/users/:id` | ADMIN | تفاصيل مستخدم |
| PATCH | `/users/:id` | ADMIN | تعديل بيانات مستخدم |
| PATCH | `/users/:id/status` | ADMIN | تفعيل أو تعطيل `{ "isActive": false }` |

**POST `/users`**
```json
{ "fullName": "سمير", "phone": "0944000111", "password": "******", "role": "RECEPTIONIST" }
// role يقبل أيضاً SUPERVISOR (مشرف الرحلة)
```

## 4. الزبائن `/customers` (استقبال ومدير)

للموظف الذي يحجز لزبون حاضر.

| Method | Path | الوصف |
|---|---|---|
| GET | `/customers?phone=0933` | بحث عن زبون برقم الهاتف |
| POST | `/customers` | إنشاء زبون بلا كلمة سر `{ fullName, phone, email? }` |

---

## 5. المدن والمسارات

| Method | Path | الدور | الوصف |
|---|---|---|---|
| GET | `/cities` | عام | المدن الفعّالة |
| POST | `/cities` | ADMIN | إضافة مدينة `{ name, code }` |
| PATCH | `/cities/:id` | ADMIN | تعديل أو تعطيل |
| GET | `/routes?originCityId=&destinationCityId=` | ADMIN, RECEPTIONIST | المسارات |
| POST | `/routes` | ADMIN | `{ originCityId, destinationCityId, description }` |
| PATCH | `/routes/:id` | ADMIN | تعديل |
| PATCH | `/routes/:id/status` | ADMIN | `{ "isActive": false }` |

يمنع النظام مسارين متطابقين، ويمنع أن تكون المدينتان نفسها (`VALIDATION_ERROR`).

---

## 6. البولمانات ومخططات المقاعد

### أنواع البولمانات `/bus-types`
| Method | Path | الدور |
|---|---|---|
| GET | `/bus-types` | ADMIN, RECEPTIONIST |
| POST | `/bus-types` | ADMIN |
| PATCH | `/bus-types/:id` | ADMIN |

### مخططات المقاعد `/seat-layouts`
| Method | Path | الدور | الوصف |
|---|---|---|---|
| GET | `/seat-layouts?busTypeId=` | كل المسجلين | قائمة المخططات |
| GET | `/seat-layouts/:id` | كل المسجلين | المخطط مع كل مقاعده |
| POST | `/seat-layouts` | ADMIN | إنشاء مخطط وتوليد مقاعده تلقائياً |
| PATCH | `/seat-layouts/:id` | ADMIN | تعديل الاسم |
| PATCH | `/seat-layouts/:id/seats/:seatId` | ADMIN | تعديل مقعد (نوعه، تعطيله) |

**POST `/seat-layouts`** يولّد المقاعد من وصف بسيط:
```json
{
  "busTypeId": "..",
  "name": "عادي كبير 45",
  "pattern": "2+2",
  "rows": 11,
  "lastRowExtraSeats": 1
}
```
الأنماط المسموحة: `2+2` و`2+1` و`1+1`. أما نمط المقعد الأخير في الصف الأخير فتتحدد قاعدته مع صاحب الشركة.

**استجابة GET `/seat-layouts/:id`**
```json
{
  "id": "..", "name": "عادي كبير 45", "totalSeats": 45,
  "seats": [
    { "id": "..", "seatNumber": "1A", "rowNumber": 1, "columnPosition": "LEFT_WINDOW", "seatType": "NORMAL", "isActive": true }
  ]
}
```

### البولمانات `/buses`
| Method | Path | الدور |
|---|---|---|
| GET | `/buses?status=` | ADMIN |
| POST | `/buses` | ADMIN |
| GET | `/buses/:id` | ADMIN |
| PATCH | `/buses/:id` | ADMIN |
| PATCH | `/buses/:id/status` | ADMIN |

```json
{ "busTypeId": "..", "seatLayoutId": "..", "plateNumber": "123456", "busName": "بولمان 1" }
```

---

## 7. الرحلات `/trips`

| Method | Path | الدور | الوصف |
|---|---|---|---|
| GET | `/trips/search` | عام | بحث الزبون عن رحلات متاحة |
| GET | `/trips/:id` | عام | تفاصيل رحلة |
| GET | `/trips/:id/seats` | عام | حالة كل مقعد في الرحلة |
| GET | `/trips` | ADMIN | قائمة الرحلات مع فلاتر |
| POST | `/trips` | ADMIN | إنشاء رحلة واحدة |
| PATCH | `/trips/:id` | ADMIN | تعديل (وقت، سعر، بولمان، طاقم). تغيير الوقت يُرسل إشعاراً لكل من حجز في الرحلة |
| POST | `/trips/:id/cancel` | ADMIN | إلغاء رحلة |
| POST | `/trips/:id/complete` | ADMIN | إنهاء الرحلة يدوياً: تصبح `COMPLETED` وتتحول حجوزاتها المؤكدة إلى `COMPLETED` |

**GET `/trips/search?originCityId=..&destinationCityId=..&date=2026-11-10`**
```json
{
  "success": true,
  "data": [
    {
      "id": "..", "status": "SCHEDULED",
      "origin": { "id": "..", "name": "دمشق" },
      "destination": { "id": "..", "name": "حلب" },
      "departureDateTime": "2026-11-10T05:00:00.000Z",
      "arrivalDateTime": "2026-11-10T10:00:00.000Z",
      "price": 45000,
      "bus": { "busName": "بولمان 1", "busType": "عادي" },
      "availableSeats": 31,
      "totalSeats": 45
    }
  ]
}
```
الرحلات الملغاة والممتلئة والتي مضى وقتها لا تظهر.

**GET `/trips/:id/seats`** (هذا أهم endpoint للموبايل وللاستقبال)
```json
{
  "data": {
    "tripId": "..", "totalSeats": 45,
    "seats": [
      { "seatId": "..", "seatNumber": "1A", "rowNumber": 1, "columnPosition": "LEFT_WINDOW",
        "seatType": "NORMAL", "state": "AVAILABLE", "heldByMe": false }
    ]
  }
}
```
`state = HELD` للمقعد المحتجز مؤقتاً لشخص آخر، و`heldByMe = true` للمقعد الذي احتجزه المستخدم الحالي.

**POST `/trips`**
```json
{ "routeId": "..", "busId": "..", "departureDateTime": "..", "arrivalDateTime": "..", "price": 45000,
  "driverId": "..", "assistantId": ".." }
```
`driverId` و`assistantId` اختياريان. ويظهر الطاقم في `GET /trips/:id` لـADMIN وSUPERVISOR فقط، ولا يظهر للعامة.
الأخطاء: `BUS_CONFLICT`, `DUPLICATE_TRIP`, `DRIVER_CONFLICT`, `VALIDATION_ERROR`.

**الإنهاء التلقائي:** بعد `arrivalDateTime` تتحول الرحلة إلى `COMPLETED` تلقائياً، ويمكن للمدير إنهاؤها يدوياً بـ`/complete`.

**POST `/trips/:id/cancel`**
```json
// الطلب
{ "reason": "عطل في البولمان", "confirm": false }
// الاستجابة عندما confirm = false: معاينة فقط
{ "data": { "affectedBookings": 30, "willCancel": false } }
// عندما confirm = true: يُلغي الرحلة وحجوزاتها ويرسل إشعارات
{ "data": { "affectedBookings": 30, "willCancel": true, "notified": 30 } }
```

---

## 8. جداول الرحلات المتكررة `/schedules` (مدير)

| Method | Path | الوصف |
|---|---|---|
| GET | `/schedules` | قائمة الجداول |
| POST | `/schedules` | إنشاء جدول |
| GET | `/schedules/:id` | تفاصيل جدول |
| PATCH | `/schedules/:id` | تعديل جدول |
| PATCH | `/schedules/:id/status` | إيقاف أو تفعيل `{ "isActive": false }` |
| POST | `/schedules/:id/preview` | معاينة التعارضات قبل التوليد |
| POST | `/schedules/:id/generate` | توليد الرحلات الفعلية |

**POST `/schedules`**
```json
{
  "routeId": "..", "busId": "..",
  "departureTime": "08:00", "durationMinutes": 300,
  "recurrenceRule": { "type": "WEEKLY", "daysOfWeek": [0, 2, 4] },
  "startDate": "2026-11-10", "endDate": "2026-12-31",
  "price": 45000,
  "driverId": "..", "assistantId": ".."
}
```
`driverId` و`assistantId` اختياريان وتُنسخ إلى كل رحلة مولَّدة، وتعارض الطاقم يظهر في `conflicts` بسبب `DRIVER_CONFLICT`. `type` يأخذ `DAILY` أو `WEEKLY` أو `MONTHLY`. في الأسبوعي `daysOfWeek` من 0 (الأحد) إلى 6، وفي الشهري `daysOfMonth`.

**POST `/schedules/:id/preview` و `/generate`**
```json
// الطلب
{ "from": "2026-11-10", "to": "2026-11-30" }
// الاستجابة
{ "data": { "willCreate": ["2026-11-10", "2026-11-12"], "skippedDuplicates": ["2026-11-14"], "conflicts": [{ "date": "2026-11-16", "reason": "BUS_CONFLICT" }] } }
```
`preview` لا يكتب شيئاً. أما `generate` فيعيد نفس الشكل لكن بعد الإنشاء (`created` بدل `willCreate`).

---

## 9. احتجاز المقاعد المؤقت `/holds`

| Method | Path | الدور | الوصف |
|---|---|---|---|
| POST | `/holds` | CUSTOMER, RECEPTIONIST | احتجاز مقاعد |
| DELETE | `/holds/:holdId` | صاحب الاحتجاز | تحرير المقاعد |

**POST `/holds`**
```json
// الطلب
{ "tripId": "..", "seatIds": ["..", ".."] }
// الاستجابة
{ "data": { "holdId": "..", "tripId": "..", "seatIds": ["..", ".."], "expiresAt": "2026-11-07T10:10:00.000Z" } }
```
الاحتجاز كله أو لا شيء: إن كان مقعد واحد غير متاح يفشل الطلب كله بـ`SEAT_ALREADY_BOOKED` وتحدد `details` المقاعد المشكلة.

---

## 10. الحجوزات `/bookings`

| Method | Path | الدور | الوصف |
|---|---|---|---|
| POST | `/bookings` | CUSTOMER, RECEPTIONIST | إنشاء حجز من احتجاز |
| GET | `/bookings/my` | CUSTOMER | حجوزاتي |
| GET | `/bookings` | ADMIN, RECEPTIONIST | قائمة الحجوزات (للاستقبال: حجوزاته فقط ما لم يُطلب غير ذلك) |
| GET | `/bookings/by-reference/:ref` | ADMIN, RECEPTIONIST | بحث برقم الحجز |
| GET | `/bookings/:id` | صاحب الحجز أو الموظفون | تفاصيل حجز |
| PATCH | `/bookings/:id` | ADMIN, RECEPTIONIST | تعديل بيانات المسافرين |
| POST | `/bookings/:id/cancel` | صاحب الحجز أو الموظفون | إلغاء |
| GET | `/bookings/:id/ticket` | صاحب الحجز أو الموظفون | بيانات التذكرة الإلكترونية |
| GET | `/bookings/:id/receipt` | ADMIN, RECEPTIONIST | بيانات الإيصال للطباعة |

**POST `/bookings`**
```json
{
  "tripId": "..", "holdId": "..",
  "customerId": "..",
  "passengers": [
    { "seatId": "..", "passengerName": "أحمد علي", "passengerPhone": "0933123456", "passengerDocument": "01020304" }
  ]
}
```
- `customerId` يُرسَل من الاستقبال فقط. أما الزبون فيُؤخذ من التوكن.
- يجب أن يطابق `passengers` المقاعد المحتجزة تماماً.
- الأخطاء: `HOLD_EXPIRED`, `SEAT_ALREADY_BOOKED`, `VALIDATION_ERROR`.

**الاستجابة**
```json
{
  "data": {
    "id": "..", "bookingReference": "BK-7F3K2A", "status": "PENDING", "paymentStatus": "UNPAID",
    "totalPrice": 90000, "expiresAt": "2026-11-07T12:00:00.000Z",
    "trip": { "id": "..", "origin": "دمشق", "destination": "حلب", "departureDateTime": ".." },
    "seats": [ { "seatNumber": "1A", "passengerName": "أحمد علي", "seatPrice": 45000 } ]
  }
}
```
سعر كل مقعد يُحفظ وقت الحجز ولا يتأثر بتغيير سعر الرحلة لاحقاً.

في `GET /bookings/:id` يظهر لكل مقعد `boardingStatus` (`NOT_BOARDED` أو `BOARDED`).

**POST `/bookings/:id/cancel`**
```json
// الطلب
{ "reason": "تغيرت خطتي", "confirm": false }
// الاستجابة (confirm = false: معاينة)
{ "data": { "allowed": true, "refundAmount": 45000, "refundPercent": 50 } }
```
مع `confirm = true` يُنفَّذ الإلغاء وتتحرر المقاعد.

**GET `/bookings/:id/ticket`** يعيد: رقم الحجز، الرحلة، المقاعد والمسافرين، الحالة، ونصاً `qrPayload` **موقّعاً من الخادم**، تحوّله الواجهة إلى رمز مربّع دون أي تعديل عليه. ويستعمله المشرف في `/boarding/scan`.

**GET `/bookings/:id/receipt`** يعيد: رقم الحجز، اسم الشركة، بيانات الرحلة، المسافرين، المبلغ، الموظف، وتاريخ الدفع.

---

## 11. الدفع `/payments` (استقبال ومدير)

| Method | Path | الوصف |
|---|---|---|
| POST | `/bookings/:id/payments` | تسجيل دفع نقدي وتأكيد الحجز |
| GET | `/bookings/:id/payments` | دفعات حجز |
| POST | `/payments/:id/refund` | تسجيل استرجاع مبلغ |

**POST `/bookings/:id/payments`**
```json
{ "amount": 90000, "method": "CASH" }
```
عند اكتمال المبلغ: `status = CONFIRMED` و`paymentStatus = PAID` ويصل الزبون إشعار. أما إن كان المبلغ أقل فـ`PARTIALLY_PAID` ويبقى الحجز `PENDING`.

---

## 12. الإشعارات `/notifications`

| Method | Path | الوصف |
|---|---|---|
| GET | `/notifications?unread=true` | إشعاراتي |
| PATCH | `/notifications/:id/read` | قراءة إشعار |
| PATCH | `/notifications/read-all` | قراءة الكل |

```json
{ "id": "..", "title": "تم تأكيد حجزك", "message": "رقم الحجز BK-7F3K2A", "isRead": false, "createdAt": ".." }
```

---

## 13. التقارير وسجل العمليات (مدير)

| Method | Path | الوصف |
|---|---|---|
| GET | `/reports/summary?from=&to=` | أعداد وإيرادات إجمالية |
| GET | `/reports/bookings?from=&to=&groupBy=day` | الحجوزات مجمعة بـ`day` أو `route` أو `employee` |
| GET | `/audit-logs?userId=&entityType=&from=&to=` | سجل العمليات |

**GET `/reports/summary`**
```json
{ "data": { "totalBookings": 420, "confirmed": 380, "cancelled": 30, "expired": 10, "revenue": 18500000, "occupancyRate": 0.74 } }
```

---

## 14. السائقون والطاقم `/drivers` (مدير)

| Method | Path | الوصف |
|---|---|---|
| GET | `/drivers?q=&crewType=&isActive=` | قائمة السائقين والمساعدين |
| POST | `/drivers` | إضافة `{ fullName, phone, licenseNumber?, crewType }` |
| GET | `/drivers/:id` | تفاصيل |
| PATCH | `/drivers/:id` | تعديل |
| PATCH | `/drivers/:id/status` | تفعيل أو تعطيل `{ "isActive": false }` |

السائق والمساعد ليسا مستخدمين للنظام (لا دخول ولا كلمة سر)، فهما سجلات تُربط بالرحلات فقط. ولا يُربط سائق معطّل برحلة (`VALIDATION_ERROR`).

---

## 15. صعود الركاب `/boarding` (مشرف ومدير)

يستعمله مشرف الرحلة من تطبيق الموبايل (دور `SUPERVISOR`).

| Method | Path | الدور | الوصف |
|---|---|---|---|
| GET | `/boarding/trips?date=2026-11-10` | SUPERVISOR, ADMIN | رحلات اليوم مع أعداد الصعود |
| GET | `/boarding/trips/:tripId/passengers` | SUPERVISOR, ADMIN | كشف الركاب وحالة كل مقعد |
| POST | `/boarding/scan` | SUPERVISOR, ADMIN | فحص تذكرة (لا يسجّل صعوداً) |
| POST | `/boarding/check-in` | SUPERVISOR, ADMIN | تسجيل صعود مقاعد محددة |
| POST | `/boarding/undo` | SUPERVISOR, ADMIN | التراجع عن تسجيل خاطئ |

**GET `/boarding/trips`**
```json
{ "data": [ { "tripId": "..", "origin": "دمشق", "destination": "حلب", "departureDateTime": "..",
              "bus": { "busName": "بولمان 1", "plateNumber": "123456" },
              "totalPassengers": 31, "boarded": 12 } ] }
```

**GET `/boarding/trips/:tripId/passengers`**
```json
{ "data": { "tripId": "..", "totalPassengers": 31, "boarded": 12,
  "passengers": [ { "bookingId": "..", "bookingReference": "BK-7F3K2A", "bookingStatus": "CONFIRMED",
                    "seatId": "..", "seatNumber": "1A", "passengerName": "أحمد علي",
                    "boardingStatus": "NOT_BOARDED", "boardedAt": null } ] } }
```
الحجوزات الملغاة والمنتهية لا تظهر في الكشف.

**POST `/boarding/scan`**
```json
// الطلب: أحد الحقلين (الثاني احتياط عند تعذّر المسح)
{ "tripId": "..", "qrPayload": "..." }
{ "tripId": "..", "bookingReference": "BK-7F3K2A" }
// الاستجابة
{ "data": { "bookingId": "..", "bookingReference": "BK-7F3K2A",
            "passengers": [ { "seatId": "..", "seatNumber": "1A", "passengerName": "أحمد علي", "boardingStatus": "NOT_BOARDED" } ] } }
```
الأخطاء: `INVALID_TICKET`, `WRONG_TRIP`, `BOOKING_NOT_CONFIRMED`.

**POST `/boarding/check-in`**
```json
{ "tripId": "..", "bookingId": "..", "seatIds": [".."] }
// الاستجابة
{ "data": { "checkedIn": [".."], "boarded": 13, "totalPassengers": 31 } }
```
العملية ذرّية: إن كان أحد المقاعد قد صعد من قبل يفشل الطلب كله بـ`ALREADY_BOARDED` وتحدد `details` المقاعد. وتُسجَّل في سجل العمليات (من سجّل ومتى).

**POST `/boarding/undo`**
```json
{ "tripId": "..", "bookingId": "..", "seatIds": [".."], "reason": "تسجيل خاطئ" }
```

---

## 16. فحص الخدمة
| Method | Path | الوصف |
|---|---|---|
| GET | `/health` | يعيد `{ "status": "ok" }` |

---

## 17. مصفوفة الصلاحيات المختصرة

| المجموعة | عام | CUSTOMER | RECEPTIONIST | ADMIN | SUPERVISOR |
|---|---|---|---|---|---|
| auth | ✓ | ✓ | ✓ | ✓ | ✓ |
| users | | | | ✓ | |
| customers | | | ✓ | ✓ | |
| cities (قراءة) | ✓ | ✓ | ✓ | ✓ | |
| cities/routes/buses/layouts (كتابة) | | | | ✓ | |
| trips (بحث، تفاصيل، مقاعد) | ✓ | ✓ | ✓ | ✓ | |
| trips/schedules (كتابة) | | | | ✓ | |
| holds | | ✓ | ✓ | | |
| bookings (إنشاء) | | ✓ | ✓ | | |
| bookings (قراءة/إلغاء حجوزاته) | | ✓ | ✓ | ✓ | |
| bookings (تعديل) | | | ✓ | ✓ | |
| payments | | | ✓ | ✓ | |
| reports + audit-logs | | | | ✓ | |
| drivers | | | | ✓ | |
| boarding | | | | ✓ | ✓ |
| trips (إنهاء `/complete`) | | | | ✓ | |
