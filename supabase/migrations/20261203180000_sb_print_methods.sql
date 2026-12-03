-- SB Print Studio print methods
-- Additive and SB-brand scoped. Never reads or writes Lake Fresh tables/data.
--
-- Methods are admin-managed and tied to compatible cloth types so the
-- storefront only offers finishes that suit the selected fabric.

create table if not exists public.sb_print_methods (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  method_key text not null,
  name text not null,
  description text,
  price_adjustment_mwk integer not null default 0,
  production_days_extra integer not null default 0,
  cloth_types text[] not null default array['100% Cotton']::text[],
  is_default boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_methods_brand_key_unique unique (brand_id, method_key)
);

create unique index if not exists sb_print_methods_one_default_idx
  on public.sb_print_methods (brand_id)
  where is_default;

alter table public.sb_print_methods enable row level security;

drop policy if exists "sb_print_methods_public_read" on public.sb_print_methods;
create policy "sb_print_methods_public_read" on public.sb_print_methods
  for select using (is_active and brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

drop policy if exists "sb_print_methods_admin_all" on public.sb_print_methods;
create policy "sb_print_methods_admin_all" on public.sb_print_methods
  for all using (public.has_brand_access(brand_id))
  with check (public.has_brand_access(brand_id));

-- Persist the chosen finish on production records and custom requests.
alter table public.sb_print_order_items
  add column if not exists cloth_type text,
  add column if not exists print_method_key text,
  add column if not exists print_method_name text,
  add column if not exists print_method_price_mwk integer not null default 0;

alter table public.sb_print_custom_requests
  add column if not exists cloth_type text,
  add column if not exists print_method_key text,
  add column if not exists print_method_name text;

insert into public.sb_print_methods (
  brand_id,
  method_key,
  name,
  description,
  price_adjustment_mwk,
  production_days_extra,
  cloth_types,
  is_default,
  is_active,
  sort_order
) values
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'organic',
    'Organic Print',
    'Water-based inks on cotton for a soft, breathable finish that ages well.',
    1500,
    0,
    array['100% Cotton', 'Organic Cotton'],
    true,
    true,
    10
  ),
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'dtf',
    'DTF',
    'Full-colour transfers for detailed artwork on cotton, blends and polyester.',
    2000,
    0,
    array['100% Cotton', 'Organic Cotton', 'Cotton Blend', 'Polycotton Blend', 'Polyester'],
    false,
    true,
    20
  ),
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'dtg',
    'DTG',
    'Direct-to-garment printing with a smooth, soft finish on cotton and cotton blends.',
    3000,
    0,
    array['100% Cotton', 'Organic Cotton', 'Cotton Blend'],
    false,
    true,
    30
  ),
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'embroidery',
    'Embroidery',
    'Stitched names, numbers and logos with a premium, durable texture.',
    4500,
    1,
    array['100% Cotton', 'Cotton Blend', 'Fleece'],
    false,
    true,
    40
  ),
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'sublimation',
    'Sublimation',
    'All-over colour for polyester and high-poly blends. Not suitable for cotton.',
    2500,
    0,
    array['Polyester', 'Polycotton Blend'],
    false,
    true,
    50
  )
on conflict (brand_id, method_key) do nothing;

-- Reserve blanks exactly as before, but store the chosen cloth type and print
-- method on each production line. Validate the method/cloth pairing so a
-- tampered cart cannot book an impossible production job.
create or replace function public.create_sb_print_order(
  p_order_id uuid,
  p_event_date date,
  p_rush boolean,
  p_custom boolean,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brand_id uuid := '11111111-1111-1111-1111-111111111111'::uuid;
  v_print_order_id uuid;
  v_print_ref text;
  v_existing_ref text;
  v_item jsonb;
  v_style text;
  v_colour text;
  v_size text;
  v_cloth_type text;
  v_method_key text;
  v_method_name text;
  v_method_price integer;
  v_method public.sb_print_methods%rowtype;
  v_quantity integer;
  v_blank record;
  v_estimated_completion date;
begin
  if not exists (
    select 1
    from public.orders o
    where o.id = p_order_id
      and o.brand_id = v_brand_id
      and (
        o.user_id = auth.uid()
        or (o.user_id is null and o.created_at > now() - interval '2 hours')
      )
  ) then
    raise exception 'Order not found.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'A Print Studio order needs at least one item.';
  end if;

  select id, print_ref
    into v_print_order_id, v_existing_ref
  from public.sb_print_orders
  where order_id = p_order_id;

  if v_print_order_id is not null then
    return jsonb_build_object('id', v_print_order_id, 'print_ref', v_existing_ref);
  end if;

  v_print_ref := 'SBP-' || upper(substr(replace(p_order_id::text, '-', ''), 1, 8));
  v_estimated_completion := current_date + case when coalesce(p_rush, false) then 2 else 4 end;

  insert into public.sb_print_orders (
    brand_id,
    order_id,
    print_ref,
    production_status,
    event_date,
    estimated_completion_date,
    rush
  ) values (
    v_brand_id,
    p_order_id,
    v_print_ref,
    'awaiting_payment',
    p_event_date,
    v_estimated_completion,
    coalesce(p_rush, false)
  )
  returning id into v_print_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_style := coalesce(nullif(v_item->>'tshirt_style', ''), 'Standard');
    v_colour := coalesce(nullif(v_item->>'tshirt_colour', ''), 'Black');
    v_size := coalesce(nullif(v_item->>'size', ''), 'M');
    v_cloth_type := coalesce(nullif(v_item->>'cloth_type', ''), '100% Cotton');
    v_method_key := coalesce(nullif(v_item->>'print_method_key', ''), 'organic');
    v_quantity := greatest(1, coalesce((v_item->>'quantity')::integer, 1));

    select *
      into v_method
    from public.sb_print_methods
    where brand_id = v_brand_id
      and method_key = v_method_key
      and is_active
    limit 1;

    if not found then
      raise exception 'That print method is not available right now. Please choose another.';
    end if;

    if cardinality(v_method.cloth_types) > 0
       and not (v_cloth_type = any(v_method.cloth_types)) then
      raise exception '% is not available for % cloth. Please choose another method.',
        v_method.name, v_cloth_type;
    end if;

    v_method_name := v_method.name;
    v_method_price := greatest(
      0,
      coalesce((v_item->>'print_method_price_mwk')::integer, v_method.price_adjustment_mwk, 0)
    );

    insert into public.sb_print_order_items (
      brand_id,
      print_order_id,
      design_id,
      moment_key,
      design_name,
      tshirt_style,
      tshirt_colour,
      size,
      cloth_type,
      print_method_key,
      print_method_name,
      print_method_price_mwk,
      quantity,
      unit_price_mwk,
      line_total_mwk,
      personalisation,
      group_people,
      preview_snapshot
    ) values (
      v_brand_id,
      v_print_order_id,
      nullif(v_item->>'design_id', '')::uuid,
      coalesce(nullif(v_item->>'moment_key', ''), 'other'),
      coalesce(nullif(v_item->>'design_name', ''), 'SB Print Studio design'),
      v_style,
      v_colour,
      v_size,
      v_cloth_type,
      v_method_key,
      v_method_name,
      v_method_price,
      v_quantity,
      greatest(0, coalesce((v_item->>'unit_price_mwk')::integer, 0)),
      greatest(0, coalesce((v_item->>'line_total_mwk')::integer, 0)),
      coalesce(v_item->'personalisation', '{}'::jsonb),
      coalesce(v_item->'group_people', '[]'::jsonb),
      coalesce(v_item->'preview_snapshot', '{}'::jsonb)
    );

    select *
      into v_blank
    from public.sb_print_blank_inventory
    where brand_id = v_brand_id
      and style = v_style
      and colour = v_colour
      and size = v_size
      and is_active
    for update;

    if not found then
      raise exception 'That tee combination is not set up yet. Please choose another colour or size.';
    end if;

    if (v_blank.quantity - v_blank.reserved_quantity) < v_quantity then
      raise exception 'Only % blank % / % / % tees are available right now.',
        greatest(0, v_blank.quantity - v_blank.reserved_quantity), v_style, v_colour, v_size;
    end if;

    update public.sb_print_blank_inventory
      set reserved_quantity = reserved_quantity + v_quantity,
          updated_at = now()
    where id = v_blank.id;
  end loop;

  return jsonb_build_object('id', v_print_order_id, 'print_ref', v_print_ref);
exception
  when unique_violation then
    select id, print_ref
      into v_print_order_id, v_existing_ref
    from public.sb_print_orders
    where order_id = p_order_id;
    return jsonb_build_object('id', v_print_order_id, 'print_ref', v_existing_ref);
end;
$$;

revoke all on function public.create_sb_print_order(uuid, date, boolean, boolean, jsonb) from public;
grant execute on function public.create_sb_print_order(uuid, date, boolean, boolean, jsonb)
  to anon, authenticated;
