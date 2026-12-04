-- SB Print Studio: close the print-on-demand gaps.
-- Additive, SB-brand scoped. Never touches Lake Fresh tables or data.
--
-- Adds admin-managed garment types, design artwork, customer artwork,
-- print areas, artwork fees, and owner-only saved designs.

-- 1. Pricing: admin-controlled artwork handling fee per tee.
alter table public.sb_print_pricing
  add column if not exists artwork_fee_mwk integer not null default 0;

-- 2. Designs: optional design artwork image. When present the storefront
--    renders it on the tee instead of the typographic fallback.
alter table public.sb_print_designs
  add column if not exists artwork_url text;

-- 3. Production lines keep everything the printer needs.
alter table public.sb_print_order_items
  add column if not exists artwork_url text,
  add column if not exists artwork_name text,
  add column if not exists artwork_fee_mwk integer not null default 0,
  add column if not exists print_area text,
  add column if not exists garment_type_key text,
  add column if not exists garment_type_name text,
  add column if not exists garment_price_adjustment_mwk integer not null default 0;

-- 4. Custom requests remember the requested garment.
alter table public.sb_print_custom_requests
  add column if not exists garment_type text;

-- 5. Admin-managed garment types replace the hardcoded tee list.
create table if not exists public.sb_print_garment_types (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  type_key text not null,
  name text not null,
  description text,
  price_adjustment_mwk integer not null default 0,
  sizes text[] not null default array['XS','S','M','L','XL','XXL']::text[],
  colours text[] not null default array['Black','White','Navy','Sand']::text[],
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sb_print_garment_types_brand_key_unique unique (brand_id, type_key)
);

alter table public.sb_print_garment_types enable row level security;

drop policy if exists "sb_print_garment_types_public_read" on public.sb_print_garment_types;
create policy "sb_print_garment_types_public_read" on public.sb_print_garment_types
  for select using (is_active and brand_id = '11111111-1111-1111-1111-111111111111'::uuid);

drop policy if exists "sb_print_garment_types_admin_all" on public.sb_print_garment_types;
create policy "sb_print_garment_types_admin_all" on public.sb_print_garment_types
  for all using (public.has_brand_access(brand_id))
  with check (public.has_brand_access(brand_id));

insert into public.sb_print_garment_types (
  brand_id, type_key, name, description, price_adjustment_mwk, sizes, colours, is_active, sort_order
) values
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'standard',
    'Standard',
    'Classic everyday fit with a clean shoulder and straight hem.',
    0,
    array['XS','S','M','L','XL','XXL'],
    array['Black','White','Navy','Sand'],
    true,
    10
  ),
  (
    '11111111-1111-1111-1111-111111111111'::uuid,
    'oversized',
    'Oversized',
    'Relaxed streetwear fit with dropped shoulders and extra room.',
    0,
    array['XS','S','M','L','XL','XXL'],
    array['Black','White','Navy','Sand'],
    true,
    20
  )
on conflict (brand_id, type_key) do nothing;

-- 6. Saved designs: keep shares public through the RPC only. The table is
--    owner-readable so a customer design library cannot leak other people's
--    names, dates or artwork.
drop policy if exists "sb_print_saved_designs_insert_public" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_insert_public" on public.sb_print_saved_designs
  for insert with check (
    brand_id = '11111111-1111-1111-1111-111111111111'::uuid
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists "sb_print_saved_designs_select_public" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_select_owner" on public.sb_print_saved_designs
  for select using (
    user_id = auth.uid()
    or public.has_brand_access(brand_id)
  );

drop policy if exists "sb_print_saved_designs_update_owner" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_update_owner" on public.sb_print_saved_designs
  for update using (user_id = auth.uid() or public.has_brand_access(brand_id))
  with check (user_id = auth.uid() or public.has_brand_access(brand_id));

drop policy if exists "sb_print_saved_designs_delete_owner" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_delete_owner" on public.sb_print_saved_designs
  for delete using (user_id = auth.uid() or public.has_brand_access(brand_id));

create index if not exists sb_print_saved_designs_user_idx
  on public.sb_print_saved_designs (brand_id, user_id, created_at desc);

-- 7. Customer artwork uploads. Guests can upload only to the dedicated
--    sb/print-uploads/ prefix in the existing public product bucket.
drop policy if exists "SB customer print artwork upload" on storage.objects;
create policy "SB customer print artwork upload" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'product-images'
    and split_part(name, '/', 1) = 'sb'
    and split_part(name, '/', 2) = 'print-uploads'
  );

-- 8. Persist garment, print area and artwork on production lines.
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
  v_garment_key text;
  v_garment_name text;
  v_garment_price integer;
  v_print_area text;
  v_artwork_url text;
  v_artwork_name text;
  v_artwork_fee integer;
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
    v_garment_key := coalesce(nullif(v_item->>'garment_type_key', ''), 'standard');
    v_garment_name := coalesce(nullif(v_item->>'garment_type_name', ''), v_style);
    v_garment_price := greatest(0, coalesce((v_item->>'garment_price_adjustment_mwk')::integer, 0));
    v_print_area := coalesce(nullif(v_item->>'print_area', ''), 'front');
    v_artwork_url := nullif(v_item->>'artwork_url', '');
    v_artwork_name := nullif(v_item->>'artwork_name', '');
    v_artwork_fee := greatest(0, coalesce((v_item->>'artwork_fee_mwk')::integer, 0));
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
      garment_type_key,
      garment_type_name,
      garment_price_adjustment_mwk,
      print_area,
      artwork_url,
      artwork_name,
      artwork_fee_mwk,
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
      v_garment_key,
      v_garment_name,
      v_garment_price,
      v_print_area,
      v_artwork_url,
      v_artwork_name,
      v_artwork_fee,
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
