-- SB Print Studio checkout bridge
-- Additive and SB-brand scoped. Does not touch Lake Fresh tables or data.

alter table public.sb_print_orders
  alter column production_status set default 'awaiting_payment';

-- Default blank stock rows for every launcher tee combination. These are
-- operational defaults, not storefront claims, and are fully admin editable.
insert into public.sb_print_blank_inventory
  (brand_id, style, colour, size, quantity, reserved_quantity, cost_price_mwk)
select
  '11111111-1111-1111-1111-111111111111'::uuid,
  style,
  colour,
  size,
  25,
  0,
  8000
from unnest(array['Standard', 'Oversized']) as style
cross join unnest(array['Black', 'White', 'Navy', 'Sand']) as colour
cross join unnest(array['XS', 'S', 'M', 'L', 'XL', 'XXL']) as size
on conflict (brand_id, style, colour, size) do nothing;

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
  v_user_id uuid := auth.uid();
  v_print_order_id uuid;
  v_print_ref text;
  v_existing_ref text;
  v_item jsonb;
  v_style text;
  v_colour text;
  v_size text;
  v_quantity integer;
  v_blank record;
  v_estimated_completion date;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to place a Print Studio order.';
  end if;

  if not exists (
    select 1
    from public.orders o
    where o.id = p_order_id
      and o.brand_id = v_brand_id
      and o.user_id = v_user_id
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
    v_quantity := greatest(1, coalesce((v_item->>'quantity')::integer, 1));

    insert into public.sb_print_order_items (
      brand_id,
      print_order_id,
      design_id,
      moment_key,
      design_name,
      tshirt_style,
      tshirt_colour,
      size,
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

grant execute on function public.create_sb_print_order(uuid, date, boolean, boolean, jsonb)
  to authenticated;
