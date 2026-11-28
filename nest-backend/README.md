# bus-api — NestJS + MongoDB

الخادم (Backend) لمنصة حجز تذاكر البولمانات. يعمل عبر **NestJS 11** و**Mongoose + MongoDB**، ويستهدف MongoDB ObjectId ومسارات مسطّحة تحت `/api/v1`.

تُشغّل طبقة Nest تطبيق API الحالي كطبقة توافق للحفاظ على جميع المسارات الحالية وسلوك الفرونت والدفع أثناء الانتقال. ويُعطّل محلل body الافتراضي في Nest حتى يستمر التحقق من Stripe Webhook على raw request body.

## المتطلبات
- Node.js 20+ (تم اختباره على v26)
- MongoDB (محلي أو Atlas) — افتراضياً `mongodb://127.0.0.1:27017/bus_api`

## الإعداد
```bash
cd nest-backend
copy .env.example .env   # عدّل القيم (MONGODB_URI، JWT_SECRET، TICKET_SECRET، ...)
npm install
npm run seed            # إنشاء admin + مدن + أنواع + مخططات + بولمانات + طاقم
npm run dev             # تشغيل en mode développement (tsx watch)
```

## السكربتات
- `npm run dev` — تشغيل مع إعادة تحميل.
- `npm run build` — `tsc` → `dist/`.
- `npm run start` — تشغيل `dist/main.js`.
- `npm run seed` — بذر البيانات (idempotent).
- `npm test` — اختبارات الوحدات (seat-layout, recurrence, refund-policy, ticket).

## هيكل المشروع

```
src/
├── main.ts                 # NestJS bootstrap + DB + jobs + graceful shutdown
├── app.module.ts           # NestJS root module
├── app.ts                  # طبقة توافق API (helmet/cors/json + routes + error handlers)
├── config/                 # env, db
├── common/                 # constants, schemas, guards, pipes, filters, errors, utils, events, jobs helpers, seat-layout
├── models/                 # Mongoose models ( centralized)
├── modules/                # كل feature: routes→controller→service→repository + schema + types
├── jobs/                   # release-holds, expire-bookings, complete-trips, generate-trips
├── routes/index.ts         # تجميع flat تحت /api/v1
└── seed.ts
```

## الطبقات
كل موديول يتبع: `routes → controller → service → repository`، مع `schema.ts` (zod) و `types.ts`.
تُستخدم طبقة التوافق مؤقتاً للحفاظ على التوافق الكامل؛ تحويل كل route/controller إلى decorators/providers خاصة بـ Nest يمكن تنفيذه تدريجياً دون تغيير العقد.

## المسارات (flat تحت /api/v1)
`/auth`, `/users`, `/customers`, `/cities`, `/routes`, `/bus-types`, `/seat-layouts`, `/buses`, `/trips`, `/schedules`, `/holds`, `/bookings`, `/payments`, `/notifications`, `/reports`, `/audit-logs`, `/drivers`, `/boarding`, `/company`.

## شكل الاستجابة
- نجاح: `{ success: true, data, meta? }` حيث `meta = { page, limit, total }`.
- خطأ: `{ success: false, error: { code, message, details } }`.

## الأدوار
`CUSTOMER`, `RECEPTIONIST`, `ADMIN`, `SUPERVISOR`.

## المهام المجدولة
- `releaseExpiredHolds` (كل دقيقة)
- `expireBookings` (كل دقيقة)
- `completeTrips` (كل دقيقة)

## الاختبارات
```bash
npm test
```

## ملاحظات
- لا توجد Prisma/Postgres بعد التبديل إلى Mongoose.
- `GET /company` (عام) يعيد اسم الشركة والعملة وإعدادات الاحتجاز/الدفع/الاسترداد.
- دفع الحجز يتم عبر Stripe Checkout. اضبط `STRIPE_SECRET_KEY` و`STRIPE_WEBHOOK_SECRET` و`FRONTEND_URL`؛
  يُحوّل النظام الأسعار من الليرة السورية إلى الدولار وفق `STRIPE_SYP_PER_USD` (افتراضياً 14300).
  تأكيد الحجز لا يتم إلا بعد أن يتحقق الخادم من أن جلسة Stripe مكتملة ومدفوعة وبالمبلغ المطابق.
  وجّه Webhook أحداث `checkout.session.completed` و`checkout.session.async_payment_succeeded`
  إلى `/api/v1/webhooks/stripe` لتأكيد الدفع حتى إذا أغلق المستخدم صفحة العودة.