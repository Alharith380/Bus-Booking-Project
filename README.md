# Bus Booking Platform

[![CI](https://github.com/Alharith380/Bus-Booking-Project/actions/workflows/ci.yml/badge.svg)](https://github.com/Alharith380/Bus-Booking-Project/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

منصة متكاملة لحجز تذاكر البولمانات: خادم API، ولوحة ويب للإدارة والاستقبال، وتطبيق جوال للزبائن.

A full-stack intercity bus ticketing system: a REST API, a web dashboard for administrators and reception staff, and a mobile app for customers. Prices are in Syrian pounds, with Stripe Checkout payments converted from SYP to USD.

## Features

- **Seat selection with temporary holds** — a seat is held for a configurable time (`HOLD_MINUTES`) while the customer pays; background jobs release expired holds and expire unpaid bookings.
- **Trips and schedules** — buses, bus types, configurable seat layouts, lines between cities, daily/monthly recurring schedules that generate trips automatically.
- **Payments** — Stripe Checkout with signature-verified webhooks (raw request body), cash and manual payments, partial payment states and a refund policy.
- **E-tickets** — signed ticket tokens (`TICKET_SECRET`) with QR codes, plus a boarding flow for drivers and reception (`BOARDED` / `NOT_BOARDED`).
- **Roles** — `ADMIN`, `RECEPTIONIST`, `DRIVER`, `CUSTOMER`, with JWT authentication.
- **Operations** — reports, notifications, audit logs, company settings.
- **Hardening** — `helmet`, CORS allow-list, rate limiting and `zod` request validation.

## Repository layout

| Folder | What it is | Stack |
|--------|-----------|-------|
| [`nest-backend`](nest-backend) | REST API under `/api/v1` | NestJS 11, MongoDB (Mongoose), Stripe, zod |
| [`frontend-web`](frontend-web) | Admin and reception dashboard | Next.js, TypeScript |
| [`front-reactNative`](front-reactNative) | Customer mobile app (search, seats, checkout, e-ticket, my bookings) | Expo Router, NativeWind |
| [`docs`](docs) | API contract and backend sprint plan | — |

The API contract in [`docs/API-ENDPOINTS.md`](docs/API-ENDPOINTS.md) is the single reference shared by the backend, the web app and the mobile app.

## Getting started

Requirements: Node.js 20+ and MongoDB (local, or Atlas).

```bash
# 1. API
cd nest-backend
cp .env.example .env     # set MONGODB_URI, JWT_SECRET, TICKET_SECRET, Stripe keys
npm install
npm run seed             # admin account, cities, bus types, seat layouts, buses, crew (idempotent)
npm run dev              # http://localhost:<PORT>/api/v1

# 2. Web dashboard
cd ../frontend-web
npm install
npm run dev              # set NEXT_PUBLIC_API_URL to the API address

# 3. Mobile app
cd ../front-reactNative
npm install
npm run start
```

## Tests

```bash
cd nest-backend
npm test    # seat layout, recurrence, refund policy, tickets, Stripe payment — 21 tests, no database needed
```

## License

MIT — see [LICENSE](LICENSE). The Expo project template inside `front-reactNative` keeps its own license file.
