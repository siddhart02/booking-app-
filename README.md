# CampusConnect — Room Booking App

A Next.js + Supabase + Tailwind app for booking Alpha/Beta/Gamma meeting rooms, built from `room-booking-prd.md` and the CampusConnect Stitch design.

## What's already set up for you

- **Database**: Supabase project `snzoqttvrxqkfslfpwju` (region ap-south-1) with `rooms`, `slots`, `bookings` tables, RLS, and an atomic `create_booking` RPC that prevents double-booking. The 3 rooms (Alpha, Beta, Gamma) are seeded.
- **Student auth**: Supabase Auth — email/password, magic link, and Google OAuth all sign in through `/login`. `bookings.user_id` links each booking to the logged-in student; the one-active-booking rule and confirmation-page access are both scoped to `auth.uid()`.
- **Admin panel**: unchanged — single shared password + signed cookie, separate from student auth.
- **Code**: the full app (student booking flow + admin dashboard) in this folder.

## Two things I need from you

### 1. The Supabase service role key

Admin features (viewing bookings with student names/emails, editing rooms, blocking slots) need Supabase's **service role key**, which only you can retrieve.

1. Go to the [Supabase dashboard](https://supabase.com/dashboard/project/snzoqttvrxqkfslfpwju/settings/api-keys).
2. Under **Project API keys**, reveal and copy the **`service_role`** secret key (starts with `eyJ...`). Do **not** use the `anon`/`publishable` key for this.
3. Add it as `SUPABASE_SERVICE_ROLE_KEY` in Vercel's project settings (see "Environment variables" below), or paste it back to me and I'll add it.

Treat this key like a password — it bypasses all database security rules. Never put it in `NEXT_PUBLIC_...` or client-side code (this app never does).

### 2. Enabling Google sign-in (optional)

Email/password and magic-link sign-in work immediately — Supabase Auth handles both natively. The **"Google Workspace"** button on `/login` needs one extra step because Google OAuth requires credentials from a Google Cloud project that only you can create:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID** (type: Web application).
2. Add this **Authorized redirect URI**: `https://snzoqttvrxqkfslfpwju.supabase.co/auth/v1/callback`.
3. In the [Supabase dashboard → Authentication → Providers → Google](https://supabase.com/dashboard/project/snzoqttvrxqkfslfpwju/auth/providers), toggle it on and paste in the Client ID + Client Secret.

Until this is done, the Google button will show an error — email/password and magic link work fine in the meantime.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the blanks (or tell me and I can set them on Vercel for you). Where these values came from:

| Variable | Value | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://snzoqttvrxqkfslfpwju.supabase.co` | Already filled in `.env.example`. |
| `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIs...` (see `.env.example`) | Same anon key, used server-side and (with the `NEXT_PUBLIC_` prefix) in the browser for Supabase Auth. Safe to expose — access is governed by RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | *(you provide — see above)* | Secret. Server-only. |
| `ADMIN_PASSWORD_HASH` | `$2a$10$Q2iOQe5x7l3MV4ZeLtbLteJUgsVuEEyrA8z60fEAqZbsoLiIOBYTS` | bcrypt hash of your admin password (below). |
| `ADMIN_SESSION_SECRET` | `68c0dc492b95be3a7c72eb9033f587a5c27d038df1a89384e5e9415b86f65bc8` | Random secret used to sign the admin login cookie. |
| `CRON_SECRET` | `c5ed2d102fd077e62b16a748f7e55f4c7b102b41346c59ff` | Protects the daily slot-generation endpoint from public calls. |
| `CAMPUS_TIMEZONE` | `Asia/Kolkata` | Used to interpret each room's open/close time and format dates for students. |
| `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` / `GMAIL_REFRESH_TOKEN` / `GMAIL_SENDER_EMAIL` | *(blank — email disabled for now)* | See "Adding email later" below. |

### Your admin login

- **URL**: `/admin/login`
- **Password**: `k0Txnu4TmIR0rn01`

Save this somewhere safe (e.g. a password manager) — it isn't stored in plaintext anywhere, only its bcrypt hash.

## Adding confirmation emails (Gmail API)

The PRD calls for booking confirmation emails sent via the **Gmail API**, from a Google account you own. Right now email sending is stubbed — bookings work fully without it, they just don't send an email (logged on the server, not shown as an error to students). To turn it on:

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create (or reuse) an OAuth 2.0 Client ID (Web application) and enable the **Gmail API** for the project.
2. Generate a refresh token for the Gmail account you want to send from, with the `https://www.googleapis.com/auth/gmail.send` scope — the easiest way is [Google's OAuth 2.0 Playground](https://developers.google.com/oauthplayground): use your own Client ID/Secret (gear icon → "Use your own OAuth credentials"), authorize the `gmail.send` scope signed in as the sending account, then exchange for tokens and copy the refresh token.
3. Give me the four values (`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_SENDER_EMAIL`) — I'll add them to the deployment. No code changes needed; it activates automatically.

## How slot generation works

Every room's available time slots (next 7 rolling days) are generated automatically once a day by a Vercel Cron job (`vercel.json`, `/api/cron/generate-slots`, runs at 2:00 AM UTC). You can also trigger it manually any time from **Admin → Rooms → "Generate Slots Now"**.

## Local development

```bash
npm install
npm run dev
```

You'll need Node.js 18.18+ installed, and a filled-in `.env.local`.

## Project structure

```
app/
  page.tsx                Redirects to /details (signed in) or /login
  login/                  Supabase Auth sign-in (email/password, magic link, Google)
  auth/callback/          OAuth / magic-link / password-reset redirect handler
  auth/signout/           Signs out, redirects to /login
  details/                Room selection (protected) — identity from the session
  book/[roomId]/          Slot selection (protected)
  confirm/[slotId]/       Review & confirm booking (protected)
  confirmation/[id]/      Success page (protected)
  admin/                  Admin login + dashboard (Rooms/Slots/Bookings tabs) — separate auth
  api/                    All backend routes (student + admin + cron)
components/               Shared UI + admin dashboard panels
lib/
  supabase/browser.ts     Supabase client for Client Components
  supabase/server.ts      Supabase client for Server Components/Route Handlers (cookie-based session)
  supabase.ts             Anon + service-role clients for public reads / admin routes
  email.ts                Gmail API confirmation email
middleware.ts             Protects student routes (Supabase session) and /admin (password cookie)
vercel.json                Daily cron config
```
