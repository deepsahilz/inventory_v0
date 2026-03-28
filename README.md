# Inventory Management System

A full-stack inventory management web application built with **Next.js 16**, **Supabase**, and **shadcn/ui**. Manage products, warehouses, stock operations, and track inventory movements across multiple locations.

---

## Features

- **Dashboard** — Overview of stock health, low-stock alerts, and recent operations
- **Product Catalog** — Manage SKUs with categories, pricing, unit of measure, and stock thresholds
- **Stock Operations**
  - **Receipts** — Record incoming stock from suppliers
  - **Deliveries** — Record outgoing shipments to customers
  - **Transfers** — Move stock between warehouse locations
  - **Adjustments** — Correct stock levels (e.g. after physical counts)
- **Stock Ledger** — Full audit trail of all inventory movements
- **Warehouse & Location Management** — Multiple warehouses with named shelf/bin locations
- **User Profiles & Roles** — `admin`, `manager`, and `staff` roles with Row-Level Security enforced in Supabase
- **Authentication** — Email/password login via Supabase Auth with protected routes

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| UI Components | shadcn/ui + Radix UI |
| Styling | Tailwind CSS v4 |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| ORM / Client | `@supabase/ssr` |
| Forms | React Hook Form + Zod |
| Charts | Recharts |

---

## Project Structure

```
inventory_v0/
├── app/
│   ├── (dashboard)/          # Protected dashboard routes
│   │   ├── dashboard/        # Main overview page
│   │   ├── products/         # Product catalog
│   │   ├── operations/       # Receipts, deliveries, transfers, adjustments
│   │   ├── stock/ledger/     # Stock ledger / audit trail
│   │   └── settings/         # Warehouses & user settings
│   └── auth/                 # Login / signup pages
├── components/
│   ├── ui/                   # shadcn/ui base components
│   ├── dashboard/            # Dashboard-specific components
│   ├── products/             # Product form, table, dialogs
│   ├── operations/           # Operation form, line items
│   ├── stock/                # Ledger table
│   └── settings/             # Warehouse & location management
├── lib/
│   ├── supabase/             # Supabase client (server + browser)
│   └── types/                # Shared TypeScript types
├── scripts/
│   ├── 001_create_profiles.sql
│   ├── 002_create_warehouses.sql
│   ├── 003_create_products.sql
│   ├── 004_create_operations.sql
│   └── seed.mjs              # Database seed script
└── middleware.ts              # Auth session refresh
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd inventory_v0
npm install
# or
pnpm install
```

### 2. Configure environment variables

Copy the example below into a `.env` file at the project root and fill in your Supabase project values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SUPABASE_JWT_SECRET=<your-jwt-secret>

# Postgres (used by seed script)
POSTGRES_URL=<your-postgres-connection-string>
POSTGRES_USER=postgres
POSTGRES_PASSWORD=<your-password>
POSTGRES_DATABASE=postgres
```

> **Note:** Never commit your `.env` file or expose `SUPABASE_SERVICE_ROLE_KEY` publicly.

### 3. Set up the database

Run the SQL migration scripts in order inside the **Supabase SQL Editor**:

```
scripts/001_create_profiles.sql
scripts/002_create_warehouses.sql
scripts/003_create_products.sql
scripts/004_create_operations.sql
```

### 4. Seed demo data (optional)

Populates the database with realistic sample products, warehouses, locations, stock levels, and historical operations:

```bash
npm run seed
```

This creates:
- 6 product categories (Electronics, Office Supplies, Furniture, etc.)
- 3 warehouses with 10 named locations
- 16 sample products with SKUs and pricing
- Stock records across locations (including 2 items below minimum stock)
- 8 sample operations (receipts, deliveries, transfers, adjustment)

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign up for an account.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build the production bundle |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run seed` | Seed the database with sample data |

---

## Database Schema

### Tables

| Table | Description |
|---|---|
| `profiles` | User profiles linked to Supabase Auth; stores name, email, role |
| `warehouses` | Physical warehouse locations with a unique code |
| `locations` | Named bins/shelves/docks within a warehouse |
| `categories` | Product categories |
| `products` | Product catalog with SKU, pricing, and stock thresholds |
| `stock` | Current stock quantity per product per location |
| `stock_operations` | Header record for a receipt, delivery, transfer, or adjustment |
| `operation_lines` | Individual line items (product + quantity) for each operation |

Row-Level Security (RLS) is enabled on all tables.

---

## Authentication & Authorization

- Authentication is handled by **Supabase Auth** (email/password)
- The `middleware.ts` refreshes sessions on every request
- All dashboard routes redirect unauthenticated users to `/auth/login`
- User roles (`admin`, `manager`, `staff`) are stored in `profiles.role` and can be used to gate features

---
    
## License

This project is private. All rights reserved.
