alter table public.sb_print_order_items
  add column if not exists artwork_rotation integer not null default 0;
