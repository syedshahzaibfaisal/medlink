# What's built vs. what's next

## Fully implemented and runnable
- Database schema for every entity in the spec (Users, Patients, Doctors, Hospitals, Departments,
  DoctorHospital, Schedules/Overrides, Appointments, Payments, Reviews, Prescriptions, Notifications).
- Auth: patient/doctor registration, login, JWT access + revocable refresh tokens, role guards.
- Doctor search with all requested filters (specialty, city, hospital, fee, gender, availability).
- Slot computation from recurring schedules + one-off overrides + existing bookings.
- Booking flow with DB-level double-booking prevention, confirm/reject/cancel/complete lifecycle.
- Verified reviews (only after a completed appointment), with rolling rating recompute.
- Admin: doctor/hospital verification, user suspension, review moderation, dashboard metrics.
- Frontend: home/search, doctor profile + live booking, login/register, patient appointment history.

## Stubbed with a clear extension point (not built out)
- **Payments**: `Payment` model + `PaymentStatus` exist; wire a real provider (Stripe, or
  JazzCash/Easypaisa for Pakistan) by adding a `POST /api/payments/create-intent` route and a webhook
  handler that flips `Payment.status` and, on success, nothing else needs to change downstream.
- **Email/SMS/Push sends**: `notification.service.ts` already creates the in-app `Notification` row
  and has a single marked seam (`// TODO: wire real senders`) — drop in Nodemailer/Twilio/FCM calls
  there and every existing call site (booking, confirm, reject, cancel, review request) gets it for free.
- **Doctor & hospital dashboards (frontend)**: backend routes for confirm/reject/complete/schedule
  management exist; the doctor-facing and hospital-admin-facing Next.js pages aren't built yet — reuse
  the same `lib/api.ts` client and add role-aware pages under `app/doctor/` and `app/hospital/`.
- **Admin dashboard UI**: `GET /admin/dashboard` returns the metrics; needs a frontend page with charts
  (e.g. recharts) — the roadmap item is UI only, not data.
- **File uploads** (doctor verification docs, profile photos, prescription PDFs): `Multer` is in
  `package.json` but no upload route is wired yet; recommend S3-compatible storage (env vars already
  scaffolded in `.env.example`) with a presigned-URL upload pattern rather than proxying files through
  the API.

## Bonus features (not started — design notes only)
- **AI symptom checker**: new stateless endpoint `POST /api/symptom-check` that calls an LLM with a
  constrained prompt returning a suggested `specialization` string, which pre-fills the doctor search
  filter — no schema changes needed.
- **Video consultation**: `AppointmentType.VIDEO` already exists in the schema; add a `videoRoomUrl`
  column and integrate a provider (Twilio Video, Daily.co, or Agora) when an appointment is confirmed.
- **Medical records vault, lab test booking, ambulance booking, medicine delivery, insurance
  integration, emergency SOS**: each is naturally a new set of tables + routes following the same
  controller/service pattern used here; none of them require restructuring the existing schema.
- **Dark mode**: Tailwind `dark:` variants + a theme toggle in the frontend; no backend changes.
- **English + Urdu**: `User.language` field already exists; add `next-intl` (or similar) to the
  frontend and translate the message templates in `notification.service.ts`.

## Mobile app
Not scaffolded in this pass. Recommended approach: React Native + Expo, reusing the REST API as-is.
Most of `lib/api.ts`'s functions can be copied directly; only the storage layer (SecureStore instead
of localStorage) and navigation need to change.
