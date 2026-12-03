-- SB Print Studio
-- Additive, SB-brand scoped. Does not touch LF tables or data.

create table if not exists public.sb_print_pricing (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  single_base_price_mwk integer not null default 18000,
  blank_tshirt_cost_mwk integer not null default 8000,
  printing_cost_mwk integer not null default 5000,
  design_setup_fee_mwk integer not null default 0,
  personalisation_fee_mwk integer not null default 0,
  rush_fee_mwk integer not null default 5000,
  delivery_fee_mwk integer not null default 2500,
  group_discount_5plus_pct integer not null default 5,
  group_discount_10plus_pct integer not null default 10,
  group_discount_20plus_pct integer not null default 15,
  custom_design_fee_mwk integer not null default 5000,
  production_days_min integer not null default 2,
  production_days_max integer not null default 4,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_pricing_brand_unique unique (brand_id)
);

create table if not exists public.sb_print_designs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  moment_key text not null,
  name text not null,
  slug text not null,
  description text,
  preview_style text not null default 'typographic',
  preview_bg text not null default '#102C54',
  preview_accent text not null default '#FFFFFF',
  preview_text text,
  base_price_mwk integer,
  allows_personalisation boolean not null default true,
  personalisation_fields jsonb not null default '[]'::jsonb,
  is_custom_request boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_designs_brand_slug_unique unique (brand_id, slug)
);

create table if not exists public.sb_print_custom_requests (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  request_ref text not null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  occasion text not null,
  desired_wording text,
  preferred_style text,
  tshirt_colour text,
  quantity integer not null default 1,
  reference_image_url text,
  deadline_date date,
  notes text,
  status text not null default 'new',
  quoted_price_mwk integer,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_custom_requests_ref_unique unique (request_ref)
);

create table if not exists public.sb_print_orders (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  print_ref text not null,
  production_status text not null default 'payment_confirmed',
  event_date date,
  estimated_completion_date date,
  rush boolean not null default false,
  custom_request_id uuid references public.sb_print_custom_requests(id) on delete set null,
  assigned_partner text,
  production_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_orders_order_unique unique (order_id),
  constraint sb_print_orders_ref_unique unique (print_ref)
);

create table if not exists public.sb_print_order_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  print_order_id uuid not null references public.sb_print_orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete set null,
  design_id uuid references public.sb_print_designs(id) on delete set null,
  moment_key text not null,
  design_name text not null,
  tshirt_style text not null,
  tshirt_colour text not null,
  size text not null,
  quantity integer not null default 1,
  unit_price_mwk integer not null default 0,
  line_total_mwk integer not null default 0,
  personalisation jsonb not null default '{}'::jsonb,
  group_people jsonb not null default '[]'::jsonb,
  preview_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sb_print_blank_inventory (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  style text not null,
  colour text not null,
  size text not null,
  quantity integer not null default 0,
  reserved_quantity integer not null default 0,
  cost_price_mwk integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_blank_inventory_unique unique (brand_id, style, colour, size)
);

create table if not exists public.sb_print_saved_designs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  share_token text not null,
  design_id uuid references public.sb_print_designs(id) on delete set null,
  moment_key text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_saved_designs_share_unique unique (share_token)
);

create table if not exists public.sb_print_partners (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  name text not null,
  contact text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sb_print_designs_brand_moment_idx on public.sb_print_designs (brand_id, moment_key, is_active, sort_order);
create index if not exists sb_print_orders_brand_status_idx on public.sb_print_orders (brand_id, production_status, created_at desc);
create index if not exists sb_print_order_items_print_order_idx on public.sb_print_order_items (print_order_id);
create index if not exists sb_print_custom_requests_brand_status_idx on public.sb_print_custom_requests (brand_id, status, created_at desc);

alter table public.sb_print_pricing enable row level security;
alter table public.sb_print_designs enable row level security;
alter table public.sb_print_custom_requests enable row level security;
alter table public.sb_print_orders enable row level security;
alter table public.sb_print_order_items enable row level security;
alter table public.sb_print_blank_inventory enable row level security;
alter table public.sb_print_saved_designs enable row level security;
alter table public.sb_print_partners enable row level security;

drop policy if exists "sb_print_pricing_public_read" on public.sb_print_pricing;
create policy "sb_print_pricing_public_read" on public.sb_print_pricing
  for select using (is_active and brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

drop policy if exists "sb_print_designs_public_read" on public.sb_print_designs;
create policy "sb_print_designs_public_read" on public.sb_print_designs
  for select using (is_active and brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

drop policy if exists "sb_print_custom_requests_insert_public" on public.sb_print_custom_requests;
create policy "sb_print_custom_requests_insert_public" on public.sb_print_custom_requests
  for insert with check (brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

drop policy if exists "sb_print_custom_requests_admin_select" on public.sb_print_custom_requests;
create policy "sb_print_custom_requests_admin_select" on public.sb_print_custom_requests
  for select using (public.has_brand_access(brand_id));

drop policy if exists "sb_print_custom_requests_admin_update" on public.sb_print_custom_requests;
create policy "sb_print_custom_requests_admin_update" on public.sb_print_custom_requests
  for update using (public.has_brand_access(brand_id));

drop policy if exists "sb_print_saved_designs_insert_public" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_insert_public" on public.sb_print_saved_designs
  for insert with check (brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

drop policy if exists "sb_print_saved_designs_select_public" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_select_public" on public.sb_print_saved_designs
  for select using (brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

do $$
declare
  t text;
begin
  foreach t in array array[
    'sb_print_pricing','sb_print_designs','sb_print_orders','sb_print_order_items',
    'sb_print_blank_inventory','sb_print_partners'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
    execute format(
      'create policy %I on public.%I for all using (public.has_brand_access(brand_id)) with check (public.has_brand_access(brand_id))',
      t || '_admin_all', t
    );
  end loop;
end $$;

drop policy if exists "sb_print_orders_customer_read" on public.sb_print_orders;
create policy "sb_print_orders_customer_read" on public.sb_print_orders
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = sb_print_orders.order_id
        and (o.user_id = auth.uid() or public.has_brand_access(sb_print_orders.brand_id))
    )
  );

drop policy if exists "sb_print_order_items_customer_read" on public.sb_print_order_items;
create policy "sb_print_order_items_customer_read" on public.sb_print_order_items
  for select using (
    exists (
      select 1 from public.sb_print_orders po
      join public.orders o on o.id = po.order_id
      where po.id = sb_print_order_items.print_order_id
        and (o.user_id = auth.uid() or public.has_brand_access(sb_print_order_items.brand_id))
    )
  );

insert into public.sb_print_pricing (brand_id)
values ('11111111-1111-1111-1111-111111111111'::uuid)
on conflict (brand_id) do nothing;
