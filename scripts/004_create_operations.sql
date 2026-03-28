-- Create stock operations table (receipts, deliveries, transfers, adjustments)
create table if not exists public.stock_operations (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  operation_type text not null check (operation_type in ('receipt', 'delivery', 'transfer', 'adjustment')),
  status text default 'draft' check (status in ('draft', 'confirmed', 'done', 'cancelled')),
  source_location_id uuid references public.locations(id),
  destination_location_id uuid references public.locations(id),
  partner_name text,
  notes text,
  scheduled_date timestamptz,
  completed_date timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create operation lines table (items in each operation)
create table if not exists public.operation_lines (
  id uuid primary key default gen_random_uuid(),
  operation_id uuid not null references public.stock_operations(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity_planned numeric(12,2) not null default 0,
  quantity_done numeric(12,2) default 0,
  created_at timestamptz default now()
);

-- Create stock ledger table (audit trail of all stock movements)
create table if not exists public.stock_ledger (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  location_id uuid not null references public.locations(id),
  operation_id uuid references public.stock_operations(id),
  quantity_change numeric(12,2) not null,
  quantity_after numeric(12,2) not null,
  movement_type text not null check (movement_type in ('in', 'out', 'adjustment')),
  reference text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- Enable RLS
alter table public.stock_operations enable row level security;
alter table public.operation_lines enable row level security;
alter table public.stock_ledger enable row level security;

-- Policies
create policy "operations_select" on public.stock_operations for select using (true);
create policy "operations_insert" on public.stock_operations for insert with check (auth.uid() is not null);
create policy "operations_update" on public.stock_operations for update using (auth.uid() is not null);
create policy "operations_delete" on public.stock_operations for delete using (auth.uid() is not null);

create policy "operation_lines_select" on public.operation_lines for select using (true);
create policy "operation_lines_insert" on public.operation_lines for insert with check (auth.uid() is not null);
create policy "operation_lines_update" on public.operation_lines for update using (auth.uid() is not null);
create policy "operation_lines_delete" on public.operation_lines for delete using (auth.uid() is not null);

create policy "ledger_select" on public.stock_ledger for select using (true);
create policy "ledger_insert" on public.stock_ledger for insert with check (auth.uid() is not null);

-- Function to generate operation reference numbers
create or replace function public.generate_operation_reference(op_type text)
returns text
language plpgsql
as $$
declare
  prefix text;
  seq_num integer;
begin
  prefix := case op_type
    when 'receipt' then 'RCV'
    when 'delivery' then 'DLV'
    when 'transfer' then 'TRF'
    when 'adjustment' then 'ADJ'
    else 'OP'
  end;
  
  select coalesce(max(
    cast(substring(reference from length(prefix) + 2) as integer)
  ), 0) + 1
  into seq_num
  from public.stock_operations
  where reference like prefix || '-%';
  
  return prefix || '-' || lpad(seq_num::text, 6, '0');
end;
$$;

-- Insert sample operations
do $$
declare
  main_wh_id uuid;
  recv_loc_id uuid;
  shelf_loc_id uuid;
  ship_loc_id uuid;
  product_id_1 uuid;
  product_id_2 uuid;
  op_id uuid;
begin
  -- Get IDs
  select id into main_wh_id from public.warehouses where code = 'WH-MAIN';
  select id into recv_loc_id from public.locations where warehouse_id = main_wh_id and code = 'RCV-01';
  select id into shelf_loc_id from public.locations where warehouse_id = main_wh_id and code = 'A-01';
  select id into ship_loc_id from public.locations where warehouse_id = main_wh_id and code = 'SHP-01';
  select id into product_id_1 from public.products where sku = 'SKU-001';
  select id into product_id_2 from public.products where sku = 'SKU-002';
  
  -- Create a sample completed receipt
  insert into public.stock_operations (reference, operation_type, status, destination_location_id, partner_name, completed_date)
  values ('RCV-000001', 'receipt', 'done', recv_loc_id, 'TechSupplier Inc.', now() - interval '2 days')
  returning id into op_id;
  
  insert into public.operation_lines (operation_id, product_id, quantity_planned, quantity_done)
  values (op_id, product_id_1, 50, 50), (op_id, product_id_2, 100, 100);
  
  -- Create a sample pending delivery
  insert into public.stock_operations (reference, operation_type, status, source_location_id, partner_name, scheduled_date)
  values ('DLV-000001', 'delivery', 'confirmed', ship_loc_id, 'Customer ABC Corp', now() + interval '1 day')
  returning id into op_id;
  
  insert into public.operation_lines (operation_id, product_id, quantity_planned, quantity_done)
  values (op_id, product_id_1, 10, 0), (op_id, product_id_2, 25, 0);
  
  -- Create a draft transfer
  insert into public.stock_operations (reference, operation_type, status, source_location_id, destination_location_id, notes)
  values ('TRF-000001', 'transfer', 'draft', shelf_loc_id, ship_loc_id, 'Prepare shipping area')
  returning id into op_id;
  
  insert into public.operation_lines (operation_id, product_id, quantity_planned, quantity_done)
  values (op_id, product_id_1, 5, 0);

exception when others then
  -- Ignore errors if data already exists
  null;
end $$;
