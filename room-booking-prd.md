# PRD: Campus Meeting Room Booking App

## 1. Overview
A web app that lets students book one of three campus meeting rooms (Alpha, Beta, Gamma) for a specific time slot, with no login required. An admin can configure room details, generate/manage slots, and view bookings via a password-protected admin panel.

## 2. Goals
- Let a student book an available room slot in under a minute, with no account creation.
- Prevent double-booking of the same slot.
- Confirm every booking by email.
- Give an admin a simple way to manage rooms, slots, and bookings.

## 3. Non-Goals
- No student login/authentication.
- No student-initiated cancellation (out of scope for v1).
- No recurring/multi-slot bookings — one active booking per student at a time.
- No mobile app — responsive web only.

## 4. Tech Stack
| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (App Router, TypeScript)** | Natural fit for Vercel deployment; API routes double as backend for Supabase calls and email sending. |
| Database | **Supabase (Postgres)** | Stores rooms, slots, bookings. Use Supabase's row-level unique constraints to prevent double-booking. |
| Hosting | **Vercel** | Deploy Next.js directly from git. |
| Email | **Resend** (free tier, ~3,000 emails/month) | Simple API, integrates cleanly with Next.js API routes/Vercel. Requires a `RESEND_API_KEY` env var. |
| Styling | Tailwind CSS | Fast to build a clean, simple UI. |

> Note: Claude Code should scaffold this as a standard Next.js + Supabase + Tailwind project. If a different stack is strongly preferred later, the data model and flows below stay the same.

## 5. Data Model (Supabase / Postgres)

### `rooms`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| name | text | "Alpha", "Beta", "Gamma" |
| capacity | int | |
| description | text | shown on booking form |
| open_time | time | e.g. 09:00 — shared across all rooms but stored per-room for future flexibility |
| close_time | time | e.g. 18:00 |
| slot_duration_minutes | int | admin-configurable per room |

### `slots`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| room_id | uuid, FK → rooms | |
| start_time | timestamptz | |
| end_time | timestamptz | |
| is_booked | boolean | default false |
| **unique constraint** on (room_id, start_time) | | prevents duplicate slot generation |

Slots are auto-generated daily (e.g. via a scheduled Supabase Edge Function or a Vercel cron job) for each room, based on that room's `open_time`, `close_time`, and `slot_duration_minutes`, for some rolling window (e.g. next 7 days).

### `bookings`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| slot_id | uuid, FK → slots, **unique** | one booking per slot — the unique constraint is what prevents double-booking |
| room_id | uuid, FK → rooms | denormalized for easy admin querying |
| student_name | text | |
| student_email | text | |
| created_at | timestamptz | default now() |
| status | text | `confirmed` (kept simple since there's no cancellation in v1) |

### Concurrency / double-booking handling
When a student confirms a slot:
1. Attempt to `INSERT` into `bookings` with that `slot_id`.
2. The `unique` constraint on `bookings.slot_id` (and/or a check that `slots.is_booked = false`) guarantees only one insert succeeds even under simultaneous requests.
3. On success: mark `slots.is_booked = true` in the same transaction, send confirmation email, show confirmation page.
4. On failure (unique violation): show the student a "This slot was just booked by someone else — please pick another" message and refresh the slot list.

This is the standard safe default for this kind of race condition — no optimistic locking or queueing needed at this scale.

## 6. User Flow (Student)
1. **Landing page**: form with Name, Email, Room dropdown (shows room name + capacity/description for the selected room). "Book" button.
2. **Slot selection**: after clicking Book, show available (unbooked, future) slots for the chosen room, grouped by day.
3. **Slot chosen**: clicking a slot highlights it and reveals a "Confirm Booking" button.
4. **Confirm**: on click, attempt the booking (see concurrency handling above).
   - Success → show confirmation page with room, date/time, name, email.
   - Failure (slot taken) → show inline error, return to slot list.
5. **Email**: confirmation email sent to the student's email with room, date, and time.
6. **One active booking rule**: before allowing a new booking, check if that email already has a `confirmed` booking with a future `start_time`. If so, block with a message ("You already have an upcoming booking for [room] at [time]").

## 7. Admin Flow
1. **Login**: simple password-protected route (single shared password via env var `ADMIN_PASSWORD`, stored as a hashed value; session via a signed cookie).
2. **Rooms**: view/edit each room's capacity, description, open/close time, slot duration.
3. **Slots**: view auto-generated slots per room/day; ability to manually block/unblock a slot if needed (e.g. for maintenance).
4. **Bookings**: view all bookings (name, email, room, time), filterable by room/date. Ability to cancel a booking on the student's behalf (frees the slot) — this is an admin action, not a student-facing feature.

## 8. Pages / Routes
| Route | Purpose |
|---|---|
| `/` | Landing page — booking form |
| `/book/[roomId]` | Slot selection for chosen room |
| `/confirm/[slotId]` | Confirm booking |
| `/confirmation/[bookingId]` | Confirmation page after successful booking |
| `/admin/login` | Admin password login |
| `/admin` | Admin dashboard (rooms/slots/bookings) |

## 9. Open Items for Future Versions (explicitly out of scope now)
- Student self-cancellation via emailed link
- Campus-email-only restriction
- Multi-slot / recurring bookings
- SMS reminders

## 10. Acceptance Criteria
- [ ] Student can complete a booking end-to-end without creating an account.
- [ ] The same slot can never be booked by two students (verified under concurrent requests).
- [ ] A student with an existing upcoming booking is blocked from making a second one.
- [ ] Confirmation email is received with correct room/date/time.
- [ ] Admin can log in, edit room details, and see all bookings.
- [ ] Slots for the next 7 days are auto-generated per room based on that room's operating hours and slot duration.
