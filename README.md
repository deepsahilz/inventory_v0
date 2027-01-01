# 📦 Inventory Management System (`inventory_v0`)

An inventory management admin dashboard built **as a demo / base prototype for a hackathon** — and put together end-to-end with AI coding tools.

It's a bit fuller than a typical CRUD demo (multi-warehouse stock tracking, operations workflow, stock ledger, charts, and Supabase auth), but it's still a prototype rather than a drop-in production system. The idea was to have a working, easy-to-run base app to build on top of during a hackathon.

---

## Screenshots

### Dashboard
![Dashboard Overview](screenshots/02-dashboard.png)

### Products
![Products Management](screenshots/03-products.png)

More screenshots of the other pages are in the [`screenshots/`](screenshots) folder.

---

## What's actually in here

- Email/password login and sign-up via **Supabase Auth** with protected routes
- Dashboard overview (total products, total stock, low-stock alerts, pending operations, bar & pie charts)
- CRUD management for **products**, **categories**, **warehouses**, and **locations**
- **Stock operations** workflow:
  - **Receipts** (incoming stock)
  - **Deliveries** (outgoing shipments)
  - **Transfers** (between warehouse locations)
  - **Adjustments** (manual count corrections)
- **Stock ledger** with a movement history audit trail

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **UI:** Tailwind CSS v4 + Radix/shadcn components
- **Charts:** Recharts
- **Database & Auth:** Supabase (PostgreSQL + `@supabase/ssr`)
- **Forms:** React Hook Form + Zod
- **Hosting:** Vercel (optional)

---

## Project Structure

```text
.
├── app/            # Pages & routes (auth + protected dashboard)
├── components/     # UI & feature components
├── hooks/          # Custom hooks
├── lib/            # Supabase clients & shared types
├── public/         # Static assets
├── screenshots/    # App screenshots
├── scripts/        # SQL schema & seed script
├── styles/         # Stylesheets
├── .env.example    # Env template
└── middleware.ts   # Auth session refresh & route protection
```

---

## Running It Locally

### 1. Clone and install

```bash
git clone <repo-url>
cd inventory_v0
npm install
```

### 2. Add your Supabase env variables

Create a free project on [Supabase](https://supabase.com), copy `.env.example` to `.env`, and paste your project URL and keys:

```bash
cp .env.example .env
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

### 3. Set up the database

Run the single schema script inside the **Supabase SQL Editor**:

```
scripts/schema.sql
```

That creates all 9 tables (`profiles`, `warehouses`, `locations`, `categories`, `products`, `stock`, `stock_operations`, `operation_lines`, `stock_ledger`), RLS policies, and the auto-profile signup trigger.

> **Tip:** If you're testing locally and don't want to wait on confirmation emails, turn off **"Confirm email"** in Supabase Dashboard → Authentication → Providers → Email.

### 4. Create the demo user & seed data (optional)

Create a user in Supabase Auth (or sign up in the app). By default, `npm run seed` signs in with:
- **Email:** `admin@gmail.com`
- **Password:** `admin123`

Then run:

```bash
npm run seed
```

Or override the credentials via env vars:

```bash
SEED_EMAIL=you@example.com SEED_PASSWORD=yourpassword npm run seed
```

That adds sample categories, warehouses, locations, products, stock across warehouses, operations, and ledger entries (safe to re-run — it skips duplicates).

### 5. Start the app

```bash
npm run dev
```

Open `http://localhost:3000` and log in with `admin@gmail.com` / `admin123` (or your own account).

---

## Deployment

If you want to host it on Vercel:

1. Push the repo to GitHub
2. Import it into Vercel
3. Add your Supabase environment variables in the project settings
4. Deploy

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Server/admin key (keep private) |
| `SEED_EMAIL` / `SEED_PASSWORD` | No | Overrides login used by `npm run seed` |

---

## Honest Heads-Up

Since this is a hackathon prototype built with AI tools:
- `scripts/001`–`004` SQL files and the live Supabase schema evolved slightly during prototyping (for example, `locations` uses `barcode` in the live DB).
- Supabase's default built-in email provider has strict rate limits — set up custom SMTP (or disable email confirmation for local demos) if sign-up emails don't arrive.
- There are a few minor TypeScript errors in some page components when running `tsc --noEmit` strictly.
- Don't commit your `.env` file anywhere (it's in `.gitignore`).

Feel free to fork it, break it, or use it as a starting point.
