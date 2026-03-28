-- Create warehouses table
create table if not exists public.warehouses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  address text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create locations table (bins/racks within warehouses)
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  warehouse_id uuid not null references public.warehouses(id) on delete cascade,
  name text not null,
  code text not null,
  location_type text default 'shelf' check (location_type in ('receiving', 'shelf', 'shipping', 'return')),
  is_active boolean default true,
  created_at timestamptz default now(),
  unique(warehouse_id, code)
);

-- Enable RLS
alter table public.warehouses enable row level security;
alter table public.locations enable row level security;

-- Policies - all authenticated users can read, admins can write
create policy "warehouses_select" on public.warehouses for select using (true);
create policy "warehouses_insert" on public.warehouses for insert with check (auth.uid() is not null);
create policy "warehouses_update" on public.warehouses for update using (auth.uid() is not null);
create policy "warehouses_delete" on public.warehouses for delete using (auth.uid() is not null);

create policy "locations_select" on public.locations for select using (true);
create policy "locations_insert" on public.locations for insert with check (auth.uid() is not null);
create policy "locations_update" on public.locations for update using (auth.uid() is not null);
create policy "locations_delete" on public.locations for delete using (auth.uid() is not null);

-- Insert default warehouse
insert into public.warehouses (name, code, address) values 
  ('Main Warehouse', 'WH-MAIN', '123 Industrial Ave, Suite 100')
on conflict (code) do nothing;

-- Insert default locations for main warehouse
insert into public.locations (warehouse_id, name, code, location_type)
select w.id, loc.name, loc.code, loc.location_type
from public.warehouses w
cross join (values 
  ('Receiving Dock', 'RCV-01', 'receiving'),
  ('Aisle A - Shelf 1', 'A-01', 'shelf'),
  ('Aisle A - Shelf 2', 'A-02', 'shelf'),
  ('Aisle B - Shelf 1', 'B-01', 'shelf'),
  ('Aisle B - Shelf 2', 'B-02', 'shelf'),
  ('Shipping Dock', 'SHP-01', 'shipping')
) as loc(name, code, location_type)
where w.code = 'WH-MAIN'
on conflict (warehouse_id, code) do nothing;
