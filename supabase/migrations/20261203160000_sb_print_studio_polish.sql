-- SB Print Studio production polish
-- Additive and SB-brand scoped. Never reads or writes Lake Fresh tables/data.

-- Track whether reserved blank stock has been handed back after cancellation.
alter table public.sb_print_orders
  add column if not exists stock_released boolean not null default false;

-- Let guests reserve blanks for the order they just created while keeping
-- signed-in customers scoped to their own order. Guest orders are only
-- eligible for two hours after creation and only once.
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

-- Read-only stock availability for the storefront and checkout. Returns the
-- first shortage so the customer gets a clear, specific message.
create or replace function public.check_sb_print_availability(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brand_id uuid := '11111111-1111-1111-1111-111111111111'::uuid;
  v_item jsonb;
  v_style text;
  v_colour text;
  v_size text;
  v_quantity integer;
  v_available integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return jsonb_build_object('ok', false, 'message', 'No Print Studio items were sent.');
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_style := coalesce(nullif(v_item->>'tshirt_style', ''), 'Standard');
    v_colour := coalesce(nullif(v_item->>'tshirt_colour', ''), 'Black');
    v_size := coalesce(nullif(v_item->>'size', ''), 'M');
    v_quantity := greatest(1, coalesce((v_item->>'quantity')::integer, 1));

    select greatest(0, quantity - reserved_quantity)
      into v_available
    from public.sb_print_blank_inventory
    where brand_id = v_brand_id
      and style = v_style
      and colour = v_colour
      and size = v_size
      and is_active;

    if v_available is null then
      return jsonb_build_object(
        'ok', false,
        'message', format('The %s / %s / %s tee is not set up yet. Please choose another option.', v_style, v_colour, v_size)
      );
    end if;

    if v_available < v_quantity then
      return jsonb_build_object(
        'ok', false,
        'message', format('Only %s %s / %s / %s tees are available right now.', v_available, v_style, v_colour, v_size)
      );
    end if;
  end loop;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.check_sb_print_availability(jsonb) from public;
grant execute on function public.check_sb_print_availability(jsonb) to anon, authenticated;

-- Hand reserved blanks back if an order is cancelled or refunded. Idempotent.
create or replace function public.sb_print_release_stock_for_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_print_order public.sb_print_orders%rowtype;
  v_item record;
begin
  select *
    into v_print_order
  from public.sb_print_orders
  where order_id = p_order_id
  for update;

  if not found or v_print_order.stock_released then
    return;
  end if;

  for v_item in
    select tshirt_style, tshirt_colour, size, sum(quantity)::integer as quantity
    from public.sb_print_order_items
    where print_order_id = v_print_order.id
    group by tshirt_style, tshirt_colour, size
  loop
    update public.sb_print_blank_inventory
      set reserved_quantity = greatest(0, reserved_quantity - v_item.quantity),
          updated_at = now()
    where brand_id = v_print_order.brand_id
      and style = v_item.tshirt_style
      and colour = v_item.tshirt_colour
      and size = v_item.size;
  end loop;

  update public.sb_print_orders
    set stock_released = true,
        updated_at = now()
  where id = v_print_order.id;
end;
$$;

revoke all on function public.sb_print_release_stock_for_order(uuid) from public;
grant execute on function public.sb_print_release_stock_for_order(uuid) to authenticated;

-- Keep production in step with the shared payment and order lifecycle. This
-- only ever updates SB print rows; Lake Fresh rows are untouched.
create or replace function public.sb_print_sync_order_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid' then
    update public.sb_print_orders
      set production_status = 'payment_confirmed',
          updated_at = now()
    where order_id = new.id
      and production_status = 'awaiting_payment';
  end if;

  if new.status in ('cancelled', 'refunded')
     and old.status is distinct from 'cancelled'
     and old.status is distinct from 'refunded' then
    perform public.sb_print_release_stock_for_order(new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists sb_print_sync_order_lifecycle on public.orders;
create trigger sb_print_sync_order_lifecycle
after update of payment_status, status on public.orders
for each row
execute function public.sb_print_sync_order_lifecycle();

-- Share links are read by token only, never by listing saved designs.
drop policy if exists "sb_print_saved_designs_select_public" on public.sb_print_saved_designs;

drop policy if exists "sb_print_saved_designs_insert_public" on public.sb_print_saved_designs;
create policy "sb_print_saved_designs_insert_public" on public.sb_print_saved_designs
  for insert with check (
    brand_id = '11111111-1111-1111-1111-111111111111'::uuid
    and (user_id is null or user_id = auth.uid())
  );

create or replace function public.get_sb_print_shared_design(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'design_id', design_id,
    'moment_key', moment_key,
    'payload', payload
  )
  from public.sb_print_saved_designs
  where share_token = p_token
    and brand_id = '11111111-1111-1111-1111-111111111111'::uuid
  limit 1;
$$;

revoke all on function public.get_sb_print_shared_design(text) from public;
grant execute on function public.get_sb_print_shared_design(text) to anon, authenticated;
