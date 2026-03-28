-- Create categories table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz default now()
);

-- Create products table
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  name text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  unit_of_measure text default 'each' check (unit_of_measure in ('each', 'kg', 'lb', 'box', 'pallet')),
  cost_price numeric(12,2) default 0,
  sell_price numeric(12,2) default 0,
  reorder_point integer default 0,
  reorder_qty integer default 0,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create stock table (quantity per product per location)
create table if not exists public.stock (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  quantity numeric(12,2) default 0,
  reserved_qty numeric(12,2) default 0,
  updated_at timestamptz default now(),
  unique(product_id, location_id)
);

-- Enable RLS
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.stock enable row level security;

-- Policies
create policy "categories_select" on public.categories for select using (true);
create policy "categories_insert" on public.categories for insert with check (auth.uid() is not null);
create policy "categories_update" on public.categories for update using (auth.uid() is not null);
create policy "categories_delete" on public.categories for delete using (auth.uid() is not null);

create policy "products_select" on public.products for select using (true);
create policy "products_insert" on public.products for insert with check (auth.uid() is not null);
create policy "products_update" on public.products for update using (auth.uid() is not null);
create policy "products_delete" on public.products for delete using (auth.uid() is not null);

create policy "stock_select" on public.stock for select using (true);
create policy "stock_insert" on public.stock for insert with check (auth.uid() is not null);
create policy "stock_update" on public.stock for update using (auth.uid() is not null);
create policy "stock_delete" on public.stock for delete using (auth.uid() is not null);

-- Insert sample categories
insert into public.categories (name, description) values 
  ('Electronics', 'Electronic devices and components'),
  ('Office Supplies', 'General office supplies and stationery'),
  ('Furniture', 'Office and warehouse furniture'),
  ('Packaging', 'Boxes, tape, and packaging materials')
on conflict (name) do nothing;

-- Insert sample products
insert into public.products (sku, name, description, category_id, unit_of_measure, cost_price, sell_price, reorder_point, reorder_qty)
select 
  p.sku, p.name, p.description, c.id, p.unit_of_measure, p.cost_price, p.sell_price, p.reorder_point, p.reorder_qty
from (values 
  ('SKU-001', 'Wireless Mouse', 'Ergonomic wireless mouse with USB receiver', 'Electronics', 'each', 12.50, 24.99, 10, 50),
  ('SKU-002', 'USB-C Cable 2m', 'High-speed USB-C charging cable', 'Electronics', 'each', 3.00, 9.99, 20, 100),
  ('SKU-003', 'A4 Copy Paper', 'Premium white copy paper, 500 sheets', 'Office Supplies', 'box', 4.50, 8.99, 50, 200),
  ('SKU-004', 'Ballpoint Pens (12pk)', 'Blue ink ballpoint pens, pack of 12', 'Office Supplies', 'box', 2.00, 5.99, 30, 100),
  ('SKU-005', 'Desk Organizer', 'Metal mesh desk organizer with 5 compartments', 'Office Supplies', 'each', 8.00, 19.99, 15, 40),
  ('SKU-006', 'Shipping Box Small', 'Corrugated cardboard box 12x10x8 inches', 'Packaging', 'each', 0.75, 1.99, 100, 500),
  ('SKU-007', 'Bubble Wrap Roll', '30ft bubble wrap roll for fragile items', 'Packaging', 'each', 5.00, 12.99, 20, 50),
  ('SKU-008', 'Packing Tape', 'Clear packing tape, 2 inch wide', 'Packaging', 'each', 1.50, 3.99, 50, 200)
) as p(sku, name, description, category_name, unit_of_measure, cost_price, sell_price, reorder_point, reorder_qty)
join public.categories c on c.name = p.category_name
on conflict (sku) do nothing;

-- Initialize stock for sample products in main warehouse locations
insert into public.stock (product_id, location_id, quantity)
select p.id, l.id, 
  case 
    when l.code = 'A-01' then floor(random() * 50 + 20)
    when l.code = 'A-02' then floor(random() * 30 + 10)
    when l.code = 'B-01' then floor(random() * 40 + 15)
    else 0
  end
from public.products p
cross join public.locations l
join public.warehouses w on w.id = l.warehouse_id
where w.code = 'WH-MAIN' and l.location_type = 'shelf'
on conflict (product_id, location_id) do nothing;
