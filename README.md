# CampusReservations — Room Booking App

A Next.js + Supabase + Tailwind app for booking Alpha/Beta/Gamma meeting rooms, built from `room-booking-prd.md`.

## What's already set up for you

- **Database**: a Supabase project (`siddhart02's Project`, region ap-south-1) with the `rooms`, `slots`, `bookings` tables, an atomic `create_booking` function that prevents double-booking, and the 3 rooms (Alpha, Beta, Gamma) already seeded.
- **Admin password**: generated for you — see below.
- **Code**: the full app (student booking flow + admin dashboard) in this folder.

## One thing I need from you: the Supabase service role key

Admin features (viewing bookings with student names/emails, editing rooms, blocking slots) need Supabase's **service role key**, which only you can retrieve — I'm not given access to it on purpose (it's the most powerful key on your project, so no tool exposes it automatically).

1. Go to the [Supabase dashboard](https://supabase.com/dashboard/project/snzoqttvrxqkfslfpwju/settings/api-keys).
2. Under **Project API keys**, reveal and copy the **`service_role`** secret key (starts with `eyJ...`). Do **not** use the `anon`/`publishable` key for this.
3. Paste it back to me in chat, or add it yourself as `SUPABASE_SERVICE_ROLE_KEY` wherever the app is deployed (see below).

Treat this key like a password — it bypasses all database security rules. Never put it in `NEXT_PUBLIC_...` or client-side code (this app never does).

## Environment variables

Copy `.env.example` to `.env.local` and fill in the blanks (or just tell me — I can set them on Vercel for you once you have the service role key). Here's what each one is and where these values came from:

| Variable | Value | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://snzoqttvrxqkfslfpwju.supabase.co` | Already filled in `.env.example`. |
| `SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNuem9xdHR2cnhxa2ZzbGZwd2p1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxMDY5NTEsImV4cCI6MjEwMjY4Mjk1MX0.2b6mjrhkpbDYmOqCwzRbq_-0RzzcrlWGJeegB6WsUA0` | Public/publishable key — safe to have here, used server-side only. |
| `SUPABASE_SERVICE_ROLE_KEY` | *(you provide — see above)* | Secret. Server-only. |
| `ADMIN_PASSWORD_HASH` | `$2a$10$Q2iOQe5x7l3MV4ZeLtbLteJUgsVuEEyrA8z60fEAqZbsoLiIOBYTS` | bcrypt hash of your admin password (below). |
| `ADMIN_SESSION_SECRET` | `68c0dc492b95be3a7c72eb9033f587a5c27d038df1a89384e5e9415b86f65bc8` | Random secret used to sign the admin login cookie. |
| `CRON_SECRET` | `c5ed2d102fd077e62b16a748f7e55f4c7b102b41346c59ff` | Protects the daily slot-generation endpoint from public calls. |
| `CAMPUS_TIMEZONE` | `Asia/Kolkata` | Used to interpret each room's open/close time and format dates for students. Tell me if your campus is elsewhere and I'll change it. |
| `RESEND_API_KEY` | *(blank — email disabled for now)* | See "Adding email later" below. |
| `RESEND_FROM_EMAIL` | `CampusReservations <onboarding@resend.dev>` | Only matters once `RESEND_API_KEY` is set. |

### Your admin login

- **URL**: `/admin/login`
- **Password**: `k0Txnu4TmIR0rn01`

Save this somewhere safe (e.g. a password manager) — I only generated it once and it isn't stored in plaintext anywhere in the code or database (only its bcrypt hash is). If you ever want it changed, tell me and I'll generate a new one.

## Adding email confirmations later

The PRD calls for booking confirmation emails via [Resend](https://resend.com) (free tier, no credit card). Right now email sending is stubbed — bookings work fully without it, they just don't send an email (this is logged on the server, not shown as an error to students). To turn it on:

1. Sign up at resend.com (free) and verify your sending domain, or use their shared test address for now.
2. Create an API key in the Resend dashboard.
3. Give me the key — I'll add it as `RESEND_API_KEY` (and `RESEND_FROM_EMAIL` if you have a verified domain) to the deployment. No code changes needed; it activates automatically.

## How slot generation works

Every room's available time slots (next 7 rolling days) are generated automatically once a day by a Vercel Cron job (`vercel.json`, `/api/cron/generate-slots`, runs at 2:00 AM UTC). You can also trigger it manually any time from **Admin → Rooms → "Generate Slots Now"** — useful right after deploying, or after changing a room's hours.

## Local development (optional)

This machine doesn't have Node.js installed, so the app was built and deployed without running it locally. If you'd like to run it on your own machine later:

```bash
npm install
npm run dev
```

You'll need Node.js 18.18+ installed first (from [nodejs.org](https://nodejs.org)), and a filled-in `.env.local`.

## Project structure

```
app/                  Next.js App Router pages + API routes
  page.tsx             Landing page (name/email/room form)
  book/[roomId]/       Slot selection
  confirm/[slotId]/    Review & confirm booking
  confirmation/[id]/   Success page
  admin/               Admin login + dashboard (Rooms/Slots/Bookings tabs)
  api/                 All backend routes (student + admin + cron)
components/           Shared UI + admin dashboard panels
lib/                  Supabase clients, admin auth, email, date/time, slot generation
middleware.ts         Protects /admin and /api/admin routes
vercel.json           Daily cron config
```
