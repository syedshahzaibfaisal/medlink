# MediLink

A doctor/hospital appointment booking platform: patients search verified doctors and hospitals,
book appointments, pay online, and leave verified reviews; doctors manage schedules and patients;
hospitals manage departments and doctors; admins verify accounts and moderate the platform.

This repo is a **working monorepo skeleton** — the database, auth, search, booking, review, and
admin-verification flows are fully implemented and runnable end-to-end. Payment provider integration,
video calls, and the "bonus" features are stubbed with clear extension points (see
`docs/ROADMAP.md`).

## Stack

| Layer      | Choice                                                        | Why |
|------------|----------------------------------------------------------------|-----|
| Frontend   | Next.js 14 (App Router) + TypeScript + Tailwind                | SSR for SEO on doctor/hospital pages, same codebase scales to a React Native mobile app later, fast to ship |
| Backend    | Node.js + Express + TypeScript                                  | Simple, battle-tested, easy to reason about; swap to NestJS later if the team wants stronger DI/module conventions |
| Database   | PostgreSQL + Prisma ORM                                        | Relational data (users, appointments, payments) benefits from strong consistency & constraints; Prisma gives type-safe queries and migrations |
| Auth       | JWT access + rotating refresh tokens                            | Stateless access tokens for API speed; refresh tokens stored server-side so they can be revoked (logout, suspension) |
| Payments   | Stripe stubbed (swap for JazzCash/Easypaisa for Pakistan market) | Payment model is provider-agnostic; controller just needs a webhook handler |
| Notifications | In-app `Notification` table now; Email (Nodemailer) / SMS (Twilio) / Push senders behind one seam (`notification.service.ts`) | One call site (`notifyAppointmentEvent`) fans out to all channels — easy to add FCM push later |
| Mobile     | Not yet scaffolded — see `docs/ROADMAP.md`                      | Recommend React Native + Expo, reusing the same REST API and most business logic/hooks |

## Repo layout

```
medilink/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # full DB schema (all 9+ tables, enums, indexes)
│   │   └── seed.ts            # sample admin/doctor/patient/hospital data
│   └── src/
│       ├── config/            # env, prisma client
│       ├── middleware/        # auth (JWT), error handling
│       ├── routes/            # one file per resource
│       ├── controllers/       # request handlers (business logic)
│       ├── services/          # token issuing, notifications
│       └── utils/validators/  # zod schemas
├── frontend/
│   └── app/                   # Next.js App Router pages: search, doctor profile+booking,
│                               # login/register, appointment history
└── docs/
    ├── ARCHITECTURE.md        # system design, data flow, scaling notes
    ├── API.md                 # endpoint reference
    └── ROADMAP.md             # what's stubbed vs. built, and how to extend it
```

## Getting started

### 1. Backend

```bash
cd backend
cp .env.example .env         # fill in DATABASE_URL at minimum
npm install
npm run prisma:migrate       # creates tables
npm run seed                 # sample admin/doctor/patient logins
npm run dev                  # http://localhost:4000
```

Seeded logins (password: `Password123!`):
- `admin@medilink.app` — admin dashboard
- `dr.amina@medilink.app` — verified cardiologist with a live schedule
- `patient@medilink.app` — patient account

### 2. Frontend

```bash
cd frontend
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:4000/api" > .env.local
npm run dev                  # http://localhost:3000
```

Try it: **Search → pick Dr. Amina Khan → pick a Mon/Wed time slot → book.** Then log in as
`dr.amina@medilink.app` (via API/Postman for now — doctor dashboard UI is a next step, see roadmap)
to confirm the appointment, and as the patient to see it move to CONFIRMED.

## Design decisions worth knowing about

- **Double-booking is impossible by construction**, not just application logic: `Appointment` has a
  `@@unique([doctorId, scheduledStart])` DB constraint, so even concurrent requests can't both win.
- **Reviews are verification-gated**: `Review.appointmentId` is unique and only created off a
  `COMPLETED` appointment owned by that patient — there's no path to a review without a real visit.
- **Doctor/hospital visibility requires admin verification**: search and profile queries filter on
  `verificationStatus: VERIFIED`, so an unverified PMC registration never appears to patients.
- **Refresh tokens are revocable**: stored in the DB (not just signed JWTs), so admin "suspend user"
  and logout actually cut off access rather than waiting for token expiry.
