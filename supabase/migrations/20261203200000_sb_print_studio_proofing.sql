-- SB Print Studio: proofing, artwork placement, and design layout system.
-- Additive, SB-brand scoped.

alter table public.sb_print_designs
  add column if not exists preview_layout text not null default 'block';

alter table public.sb_print_order_items
  add column if not exists artwork_scale numeric(5,2) not null default 1.00,
  add column if not exists artwork_offset_x numeric(5,2) not null default 0.00,
  add column if not exists artwork_offset_y numeric(5,2) not null default 0.00,
  add column if not exists proof_status text not null default 'pending_review';

alter table public.sb_print_custom_requests
  add column if not exists proof_status text not null default 'pending_review';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'sb_print_order_items_proof_status_check'
  ) then
    alter table public.sb_print_order_items
      add constraint sb_print_order_items_proof_status_check
      check (proof_status in ('pending_review', 'approved', 'changes_requested', 'not_required'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'sb_print_custom_requests_proof_status_check'
  ) then
    alter table public.sb_print_custom_requests
      add constraint sb_print_custom_requests_proof_status_check
      check (proof_status in ('pending_review', 'approved', 'changes_requested', 'not_required'));
  end if;
end $$;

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
  v_artwork_scale numeric(5,2);
  v_artwork_offset_x numeric(5,2);
  v_artwork_offset_y numeric(5,2);
  v_proof_status text;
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
    brand_id, order_id, print_ref, production_status, event_date,
    estimated_completion_date, rush
  ) values (
    v_brand_id, p_order_id, v_print_ref, 'awaiting_payment', p_event_date,
    v_estimated_completion, coalesce(p_rush, false)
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
    v_artwork_scale := least(2.00, greatest(0.50, coalesce((v_item->>'artwork_scale')::numeric, 1.00)));
    v_artwork_offset_x := least(40.00, greatest(-40.00, coalesce((v_item->>'artwork_offset_x')::numeric, 0.00)));
    v_artwork_offset_y := least(40.00, greatest(-40.00, coalesce((v_item->>'artwork_offset_y')::numeric, 0.00)));
    v_proof_status := case
      when v_artwork_url is null then 'not_required'
      else 'pending_review'
    end;
    v_quantity := greatest(1, coalesce((v_item->>'quantity')::integer, 1));

    select * into v_method
    from public.sb_print_methods
    where brand_id = v_brand_id and method_key = v_method_key and is_active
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
      brand_id, print_order_id, design_id, moment_key, design_name,
      tshirt_style, tshirt_colour, size, cloth_type,
      print_method_key, print_method_name, print_method_price_mwk,
      garment_type_key, garment_type_name, garment_price_adjustment_mwk,
      print_area, artwork_url, artwork_name, artwork_fee_mwk,
      artwork_scale, artwork_offset_x, artwork_offset_y, proof_status,
      quantity, unit_price_mwk, line_total_mwk,
      personalisation, group_people, preview_snapshot
    ) values (
      v_brand_id, v_print_order_id, nullif(v_item->>'design_id', '')::uuid,
      coalesce(nullif(v_item->>'moment_key', ''), 'other'),
      coalesce(nullif(v_item->>'design_name', ''), 'SB Print Studio design'),
      v_style, v_colour, v_size, v_cloth_type,
      v_method_key, v_method_name, v_method_price,
      v_garment_key, v_garment_name, v_garment_price,
      v_print_area, v_artwork_url, v_artwork_name, v_artwork_fee,
      v_artwork_scale, v_artwork_offset_x, v_artwork_offset_y, v_proof_status,
      v_quantity,
      greatest(0, coalesce((v_item->>'unit_price_mwk')::integer, 0)),
      greatest(0, coalesce((v_item->>'line_total_mwk')::integer, 0)),
      coalesce(v_item->'personalisation', '{}'::jsonb),
      coalesce(v_item->'group_people', '[]'::jsonb),
      coalesce(v_item->'preview_snapshot', '{}'::jsonb)
    );

    select * into v_blank
    from public.sb_print_blank_inventory
    where brand_id = v_brand_id and style = v_style and colour = v_colour and size = v_size and is_active
    for update;

    if not found then
      raise exception 'That tee combination is not set up yet. Please choose another colour or size.';
    end if;

    if (v_blank.quantity - v_blank.reserved_quantity) < v_quantity then
      raise exception 'Only % blank % / % / % tees are available right now.',
        greatest(0, v_blank.quantity - v_blank.reserved_quantity), v_style, v_colour, v_size;
    end if;

    update public.sb_print_blank_inventory
      set reserved_quantity = reserved_quantity + v_quantity, updated_at = now()
    where id = v_blank.id;
  end loop;

  return jsonb_build_object('id', v_print_order_id, 'print_ref', v_print_ref);
exception
  when unique_violation then
    select id, print_ref into v_print_order_id, v_existing_ref
    from public.sb_print_orders where order_id = p_order_id;
    return jsonb_build_object('id', v_print_order_id, 'print_ref', v_existing_ref);
end;
$$;

revoke all on function public.create_sb_print_order(uuid, date, boolean, boolean, jsonb) from public;
grant execute on function public.create_sb_print_order(uuid, date, boolean, boolean, jsonb)
  to anon, authenticated;
