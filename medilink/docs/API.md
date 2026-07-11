# API Reference

Base URL: `http://localhost:4000/api`. All authenticated routes expect `Authorization: Bearer <accessToken>`.

## Auth

| Method | Path                      | Auth | Description |
|--------|---------------------------|------|--------------|
| POST   | `/auth/register/patient`  | –    | Create a patient account |
| POST   | `/auth/register/doctor`   | –    | Create a doctor account (starts `PENDING` verification) |
| POST   | `/auth/login`             | –    | Returns `{ user, accessToken, refreshToken }` |
| POST   | `/auth/refresh`           | –    | Exchange a refresh token for a new access/refresh pair |
| POST   | `/auth/logout`            | –    | Revokes the given refresh token |

## Doctors

| Method | Path                      | Auth | Description |
|--------|---------------------------|------|--------------|
| GET    | `/doctors`                | –    | Search. Query: `specialty, city, hospitalId, gender, minFee, maxFee, availableOn, query, sortBy, page, pageSize` |
| GET    | `/doctors/:id`            | –    | Full profile incl. recent reviews and active schedule |
| GET    | `/doctors/:id/slots?date=YYYY-MM-DD` | – | Computed open slots for that day |
| GET    | `/doctors/:id/reviews`    | –    | All visible reviews for a doctor |

## Hospitals

| Method | Path             | Auth              | Description |
|--------|------------------|-------------------|--------------|
| GET    | `/hospitals`     | –                 | Search by `city`, `query` |
| GET    | `/hospitals/:id` | –                 | Profile with departments, doctors, reviews |
| POST   | `/hospitals`     | HOSPITAL_ADMIN    | Register a new hospital (starts `PENDING`) |

## Appointments (all require auth)

| Method | Path                          | Role            | Description |
|--------|-------------------------------|-----------------|--------------|
| GET    | `/appointments/me`             | PATIENT/DOCTOR  | Role-aware appointment list |
| POST   | `/appointments`                | PATIENT         | Book a slot |
| PATCH  | `/appointments/:id/confirm`    | DOCTOR          | Confirm a pending request |
| PATCH  | `/appointments/:id/reject`     | DOCTOR          | Reject a pending request |
| PATCH  | `/appointments/:id/complete`   | DOCTOR          | Mark a confirmed visit done (unlocks review) |
| PATCH  | `/appointments/:id/cancel`     | PATIENT/DOCTOR  | Cancel a pending/confirmed appointment |

## Reviews

| Method | Path       | Role    | Description |
|--------|------------|---------|--------------|
| POST   | `/reviews` | PATIENT | Review a `COMPLETED` appointment (one per appointment) |

## Admin (all require ADMIN role)

| Method | Path                          | Description |
|--------|-------------------------------|--------------|
| GET    | `/admin/dashboard`             | Headline metrics: user counts, pending verifications, appointment funnel, total revenue |
| PATCH  | `/admin/doctors/:id/verify`    | `{ status: "VERIFIED" \| "REJECTED" }` |
| PATCH  | `/admin/hospitals/:id/verify`  | `{ status: "VERIFIED" \| "REJECTED" }` |
| PATCH  | `/admin/users/:id/suspend`     | `{ suspended: boolean }` — also blocks future logins |
| PATCH  | `/admin/reviews/:id/hide`      | Removes a fake/abusive review from public view |

## Error shape

```json
{ "error": "Human-readable message", "details": { "...": "zod validation details, if applicable" } }
```
