-- Transactional notification log for SB order lifecycle (SMS + email).
-- Idempotency: at most one sent notification per order/channel/status trigger.

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  channel text not null check (channel in ('sms', 'email')),
  status_trigger text not null check (status_trigger in ('confirmed', 'dispatched', 'delivered', 'delayed')),
  recipient text not null,
  provider_message_id text,
  provider_cost numeric(12,2),
  delivery_status text not null check (delivery_status in ('sent', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists notification_logs_order_id_idx
  on public.notification_logs(order_id);

create unique index if not exists notification_logs_sent_unique
  on public.notification_logs(order_id, channel, status_trigger)
  where delivery_status = 'sent';

alter table public.notification_logs enable row level security;

drop policy if exists "notification_logs_admin_read" on public.notification_logs;
create policy "notification_logs_admin_read"
  on public.notification_logs for select
  to authenticated
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    )
  );
