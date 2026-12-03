-- SB guest checkout support
-- Additive and SB-brand scoped. Never reads or writes Lake Fresh tables/data.
--
-- The RLS policies for guest SB checkout already exist, but the anon role was
-- never granted table privileges. Without these grants a signed-out customer
-- cannot place an order, including a Print Studio order.

grant insert on public.orders to anon;
grant insert on public.order_items to anon;

-- Cancel a freshly created checkout order when the Print Studio reservation
-- fails after the order row exists. This is deliberately narrow: only unpaid
-- "new" SB orders owned by the caller (or a guest order from the last two
-- hours) can be cancelled, so guests never get general UPDATE access.
create or replace function public.cancel_sb_print_checkout_order(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brand_id uuid := '11111111-1111-1111-1111-111111111111'::uuid;
  v_cancelled integer;
begin
  update public.orders o
    set status = 'cancelled',
        updated_at = now()
  where o.id = p_order_id
    and o.brand_id = v_brand_id
    and o.status = 'new'
    and coalesce(o.payment_status, 'pending') in ('pending', 'failed', 'unpaid')
    and (
      o.user_id = auth.uid()
      or (o.user_id is null and o.created_at > now() - interval '2 hours')
    );

  get diagnostics v_cancelled = row_count;
  return v_cancelled > 0;
end;
$$;

revoke all on function public.cancel_sb_print_checkout_order(uuid) from public;
grant execute on function public.cancel_sb_print_checkout_order(uuid) to anon, authenticated;
