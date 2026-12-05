-- SB Print Studio: customer proof approval and proof notes.
-- Additive, SB-brand scoped.

alter table public.sb_print_order_items
  add column if not exists proof_note text,
  add column if not exists proof_reviewed_at timestamptz;

alter table public.sb_print_custom_requests
  add column if not exists proof_note text,
  add column if not exists proof_reviewed_at timestamptz;

create or replace function public.sb_review_print_proof(
  p_order_item_id uuid,
  p_status text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_brand_id uuid := '11111111-1111-1111-1111-111111111111'::uuid;
  v_uid uuid := auth.uid();
  v_item public.sb_print_order_items%rowtype;
  v_status text := lower(coalesce(p_status, ''));
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_uid is null then
    raise exception 'Sign in to review artwork proof.';
  end if;

  if v_status not in ('approved', 'changes_requested') then
    raise exception 'Invalid proof status.';
  end if;

  select poi.*
    into v_item
  from public.sb_print_order_items poi
  join public.sb_print_orders po on po.id = poi.print_order_id
  join public.orders o on o.id = po.order_id
  where poi.id = p_order_item_id
    and poi.brand_id = v_brand_id
    and po.brand_id = v_brand_id
    and o.brand_id = v_brand_id
    and o.user_id = v_uid
  for update of poi;

  if not found then
    raise exception 'Print item not found.';
  end if;

  if coalesce(v_item.proof_status, 'not_required') = 'not_required' then
    raise exception 'This item does not need proof review.';
  end if;

  update public.sb_print_order_items
  set proof_status = v_status,
      proof_note = v_note,
      proof_reviewed_at = now()
  where id = v_item.id;

  return jsonb_build_object(
    'ok', true,
    'id', v_item.id,
    'proof_status', v_status,
    'proof_note', v_note
  );
end;
$$;

revoke all on function public.sb_review_print_proof(uuid, text, text) from public;
grant execute on function public.sb_review_print_proof(uuid, text, text) to authenticated;
