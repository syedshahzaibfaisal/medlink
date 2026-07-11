# Architecture

## High-level system diagram

```
                     ┌─────────────────────┐
                     │   Next.js Frontend    │  (patients, doctors, hospitals — web)
                     │  (SSR + client hooks) │
                     └──────────┬────────────┘
                                │ REST (JSON, JWT bearer)
                     ┌──────────▼────────────┐        ┌──────────────────┐
                     │   Express API (TS)     │◄──────►│  Notification    │
                     │  routes → controllers  │        │  service (email/ │
                     │  → services            │        │  SMS/push seam)  │
                     └──────────┬────────────┘        └──────────────────┘
                                │ Prisma Client
                     ┌──────────▼────────────┐
                     │      PostgreSQL         │
                     └────────────────────────┘

  Future: React Native mobile app hits the same Express API.
  Future: Payment provider webhook → Express /webhooks/payment → updates Payment + Appointment.
```

## Request flow: booking an appointment

1. Patient calls `GET /api/doctors?specialty=...&city=...` → filtered, paginated, verified-only list.
2. Patient calls `GET /api/doctors/:id/slots?date=...` → server computes open slots from the doctor's
   recurring `Schedule` rows, minus `ScheduleOverride` blocks, minus already-booked `Appointment`s.
3. Patient calls `POST /api/appointments` with a chosen slot → row insert relies on the DB unique
   constraint `(doctorId, scheduledStart)` to guarantee no race-condition double booking; on conflict
   the API returns 409 and the frontend re-fetches slots.
4. `notifyAppointmentEvent` fires → in-app `Notification` rows created for both patient and doctor
   (email/SMS senders plug into the same call).
5. Doctor calls `PATCH /api/appointments/:id/confirm` (or `/reject`) → status transitions, patient notified.
6. On visit day, doctor calls `/complete` → unlocks `POST /api/reviews` for that specific appointment
   and recomputes the doctor's/hospital's rolling rating inside a DB transaction.

## Data model notes

- `User` is the identity/auth table; `Patient`, `Doctor`, `HospitalStaff` are 1:1 profile tables keyed
  off it by `role`. This keeps auth concerns (password, tokens, suspension) separate from
  role-specific profile data, and makes it trivial to add a new role later without touching auth.
- `DoctorHospital` is a join table — a doctor can practice at multiple hospitals/clinics, and a
  hospital has many doctors across `Department`s.
- `Schedule` (recurring) + `ScheduleOverride` (one-off) is the standard pattern for provider
  calendars: cheap to store, cheap to query, and handles "doctor is on leave next Tuesday" without
  mutating the recurring rule.
- `Payment` is 1:1 with `Appointment` and provider-agnostic (`provider`, `providerRef` columns) so
  Stripe can be swapped for JazzCash/Easypaisa without a schema change.

## Security

- Passwords hashed with bcrypt (cost 12).
- Access tokens are short-lived JWTs (15 min default); refresh tokens are opaque random strings
  stored server-side with an expiry and `revoked` flag — this is what makes "admin suspends a user"
  actually effective immediately, not just at next token refresh.
- `requireRole()` middleware enforces role checks at the route layer; controllers additionally verify
  resource ownership (e.g. a doctor can only confirm their own appointments) before mutating.
- `helmet`, CORS locked to `CLIENT_URL`, and a global rate limiter are on by default; tighten the
  limiter further on `/api/auth/login` in production to slow credential stuffing.

## Scaling path

- **Read-heavy search**: doctor/hospital search is the hottest read path. Add a cache (Redis) keyed
  on filter combos, or move to a search-optimized store (Elasticsearch/Meilisearch) once catalog size
  and filter complexity grow past what Postgres indexes comfortably handle.
- **Notifications**: today `notifyAppointmentEvent` runs inline; move it to a queue (BullMQ/SQS) once
  volume makes synchronous email/SMS sends a latency problem on the booking request path.
- **Multi-region / mobile**: the API is stateless (JWT + DB-backed refresh tokens), so it horizontally
  scales behind a load balancer without sticky sessions; the same API serves the future React Native app.
