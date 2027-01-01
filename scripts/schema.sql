-- schema.sql - Complete database schema for Inventory Management System
-- Run this once in the Supabase SQL Editor on a fresh project.
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).

-- ============================================================================
-- 1. Profiles (linked to auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text default 'staff' check (role in ('admin', 'manager', 'staff')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_all" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', null)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 2. Warehouses & Locations
-- ============================================================================
create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  address text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  warehouse_id uuid not null references public.warehouses(id) on delete cascade,
  name text not null,
  barcode text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.warehouses enable row level security;
alter table public.locations enable row level security;

drop policy if exists "warehouses_select" on public.warehouses;
drop policy if exists "warehouses_insert" on public.warehouses;
drop policy if exists "warehouses_update" on public.warehouses;
drop policy if exists "warehouses_delete" on public.warehouses;
create policy "warehouses_select" on public.warehouses for select using (true);
create policy "warehouses_insert" on public.warehouses for insert with check (auth.uid() is not null);
create policy "warehouses_update" on public.warehouses for update using (auth.uid() is not null);
create policy "warehouses_delete" on public.warehouses for delete using (auth.uid() is not null);

drop policy if exists "locations_select" on public.locations;
drop policy if exists "locations_insert" on public.locations;
drop policy if exists "locations_update" on public.locations;
drop policy if exists "locations_delete" on public.locations;
create policy "locations_select" on public.locations for select using (true);
create policy "locations_insert" on public.locations for insert with check (auth.uid() is not null);
create policy "locations_update" on public.locations for update using (auth.uid() is not null);
create policy "locations_delete" on public.locations for delete using (auth.uid() is not null);

-- ============================================================================
-- 3. Categories, Products & Stock
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  parent_id uuid references public.categories(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text unique not null,
  barcode text,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  unit_of_measure text default 'each',
  cost_price numeric(12,2) default 0,
  sale_price numeric(12,2) default 0,
  min_stock_level integer default 0,
  max_stock_level integer,
  is_active boolean default true,
  image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.stock (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  quantity numeric(12,2) default 0,
  reserved_quantity numeric(12,2) default 0,
  updated_at timestamptz default now(),
  unique(product_id, location_id)
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.stock enable row level security;

drop policy if exists "categories_select" on public.categories;
drop policy if exists "categories_insert" on public.categories;
drop policy if exists "categories_update" on public.categories;
drop policy if exists "categories_delete" on public.categories;
create policy "categories_select" on public.categories for select using (true);
create policy "categories_insert" on public.categories for insert with check (auth.uid() is not null);
create policy "categories_update" on public.categories for update using (auth.uid() is not null);
create policy "categories_delete" on public.categories for delete using (auth.uid() is not null);

drop policy if exists "products_select" on public.products;
drop policy if exists "products_insert" on public.products;
drop policy if exists "products_update" on public.products;
drop policy if exists "products_delete" on public.products;
create policy "products_select" on public.products for select using (true);
create policy "products_insert" on public.products for insert with check (auth.uid() is not null);
create policy "products_update" on public.products for update using (auth.uid() is not null);
create policy "products_delete" on public.products for delete using (auth.uid() is not null);

drop policy if exists "stock_select" on public.stock;
drop policy if exists "stock_insert" on public.stock;
drop policy if exists "stock_update" on public.stock;
drop policy if exists "stock_delete" on public.stock;
create policy "stock_select" on public.stock for select using (true);
create policy "stock_insert" on public.stock for insert with check (auth.uid() is not null);
create policy "stock_update" on public.stock for update using (auth.uid() is not null);
create policy "stock_delete" on public.stock for delete using (auth.uid() is not null);

-- ============================================================================
-- 4. Stock Operations, Lines & Ledger
-- ============================================================================
create table if not exists public.stock_operations (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  operation_type text not null check (operation_type in ('receipt', 'delivery', 'transfer', 'adjustment')),
  status text default 'draft' check (status in ('draft', 'confirmed', 'done', 'cancelled')),
  source_location_id uuid references public.locations(id),
  destination_location_id uuid references public.locations(id),
  scheduled_date timestamptz,
  completed_date timestamptz,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.operation_lines (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.stock_operations(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity_planned numeric(12,2) not null default 0,
  quantity_done numeric(12,2) default 0,
  created_at timestamptz default now()
);

create table if not exists public.stock_ledger (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  location_id uuid not null references public.locations(id),
  operation_id uuid references public.stock_operations(id),
  quantity_change numeric(12,2) not null,
  quantity_after numeric(12,2) not null,
  movement_type text not null check (movement_type in ('receipt', 'delivery', 'transfer', 'adjustment', 'in', 'out')),
  reference text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

alter table public.stock_operations enable row level security;
alter table public.operation_lines enable row level security;
alter table public.stock_ledger enable row level security;

drop policy if exists "operations_select" on public.stock_operations;
drop policy if exists "operations_insert" on public.stock_operations;
drop policy if exists "operations_update" on public.stock_operations;
drop policy if exists "operations_delete" on public.stock_operations;
create policy "operations_select" on public.stock_operations for select using (true);
create policy "operations_insert" on public.stock_operations for insert with check (auth.uid() is not null);
create policy "operations_update" on public.stock_operations for update using (auth.uid() is not null);
create policy "operations_delete" on public.stock_operations for delete using (auth.uid() is not null);

drop policy if exists "operation_lines_select" on public.operation_lines;
drop policy if exists "operation_lines_insert" on public.operation_lines;
drop policy if exists "operation_lines_update" on public.operation_lines;
drop policy if exists "operation_lines_delete" on public.operation_lines;
create policy "operation_lines_select" on public.operation_lines for select using (true);
create policy "operation_lines_insert" on public.operation_lines for insert with check (auth.uid() is not null);
create policy "operation_lines_update" on public.operation_lines for update using (auth.uid() is not null);
create policy "operation_lines_delete" on public.operation_lines for delete using (auth.uid() is not null);

drop policy if exists "ledger_select" on public.stock_ledger;
drop policy if exists "ledger_insert" on public.stock_ledger;
create policy "ledger_select" on public.stock_ledger for select using (true);
create policy "ledger_insert" on public.stock_ledger for insert with check (auth.uid() is not null);
