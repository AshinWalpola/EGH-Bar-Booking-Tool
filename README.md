# Bar Booking System

A full-stack private hire booking tool built with **Next.js**, **Supabase**, and **Resend**.

---

## Features

- 📅 Public booking page — clients select available dates and submit requests
- 🔒 7-day minimum notice enforced on both client and server
- 🛡️ Password-protected admin dashboard
- ✅ Admin approves/rejects bookings with one click
- 📧 Automated emails: admin notified on new request; client receives keyholder contact on approval
- 🗓️ Admin controls which dates are available for hire
- 👤 Keyholder management (stored in DB, assigned per approval)

---

## Project Structure

```
bar-booking/
├── app/
│   ├── page.tsx                        # Public booking page
│   ├── layout.tsx
│   ├── globals.css
│   ├── admin/
│   │   ├── page.tsx                    # Admin login
│   │   └── dashboard/page.tsx          # Admin dashboard
│   └── api/
│       ├── bookings/
│       │   ├── route.ts                # POST /api/bookings (submit request)
│       │   └── [id]/route.ts           # PATCH /api/bookings/:id (approve/reject)
│       ├── available-dates/route.ts    # POST/DELETE available dates
│       └── admin/
│           ├── login/route.ts
│           ├── logout/route.ts
│           ├── bookings/route.ts
│           ├── keyholders/route.ts
│           └── available-dates/route.ts
├── lib/
│   ├── supabase.ts                     # Supabase clients
│   ├── emails.ts                       # Email templates (Resend)
│   └── auth.ts                         # Admin session helper
├── middleware.ts                        # Protects /admin/dashboard
├── supabase-schema.sql                 # Run this in Supabase SQL editor
└── .env.local.example                  # Copy to .env.local and fill in
```

---

## Setup Guide

### 1. Clone & Install

```bash
git clone <your-repo>
cd bar-booking
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In the **SQL Editor**, paste and run the contents of `supabase-schema.sql`
3. Go to **Project Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

### 3. Set Up Resend (email)

1. Go to [resend.com](https://resend.com) and create an account (free)
2. Add and verify your sending domain
3. Create an API key → `RESEND_API_KEY`
4. Set `EMAIL_FROM` to a verified sender address (e.g. `bookings@yourbar.com`)

### 4. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Fill in all values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

RESEND_API_KEY=re_...
EMAIL_FROM=bookings@yourbar.com

ADMIN_EMAIL=admin@yourbar.com
ADMIN_PASSWORD=your_strong_password_here

NEXT_PUBLIC_BAR_NAME=The Vault Bar
NEXT_PUBLIC_APP_URL=https://your-deployed-url.vercel.app
```

### 5. Add a Keyholder

In Supabase, go to **Table Editor → keyholders** and add a row:
- `name`: John Smith
- `phone`: +49 123 456 7890
- `email`: john@yourbar.com
- `notes`: Available 9am–11pm

### 6. Run Locally

```bash
npm run dev
# → http://localhost:3000       (public booking page)
# → http://localhost:3000/admin (admin login)
```

---

## Deploy to Vercel (free)

```bash
npm install -g vercel
vercel
```

Then in the **Vercel dashboard → Settings → Environment Variables**, add all your `.env.local` values.

Set `NEXT_PUBLIC_APP_URL` to your Vercel URL (e.g. `https://bar-booking.vercel.app`).

---

## Admin Usage

1. Go to `/admin` and log in with your `ADMIN_PASSWORD`
2. **Available Dates tab** — add dates clients can book
3. **Bookings tab** — review pending requests, approve (assigns a keyholder + sends email) or reject
4. **Keyholders tab** — view configured keyholders (edit in Supabase)

---

## Notes

- The 7-day booking window is enforced both on the frontend (hides dates) and the API (rejects invalid requests)
- Each date can only have one pending or approved booking at a time
- Keyholder contact details are **only** sent upon admin approval — never exposed publicly
- The admin session is a simple HTTP-only cookie. For higher security, consider upgrading to Supabase Auth.
