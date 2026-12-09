-- =====================================================================
-- Admin tooling: persistent payment logs + safe ticket-type editing.
-- =====================================================================

-- ---------------------------------------------------------------------
-- payment_logs — one row per payment event (webhook, return-page check,
-- manual check, admin check, link creation, cancellation). Written only by
-- the server with the service_role key; readable only by admins.
-- ---------------------------------------------------------------------
create table public.payment_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source text not null
    check (source in ('webhook', 'return', 'manual', 'admin', 'checkout', 'cancel')),
  booking_id uuid references public.bookings (id) on delete set null,
  order_code bigint,
  amount numeric(12, 2),
  reference text,
  result text not null,
  message text
);

create index payment_logs_created_idx on public.payment_logs (created_at desc);
create index payment_logs_order_idx on public.payment_logs (order_code);
create index payment_logs_booking_idx on public.payment_logs (booking_id);

alter table public.payment_logs enable row level security;

create policy "payment_logs: admin read"
  on public.payment_logs for select
  using (public.is_admin());

grant select on public.payment_logs to authenticated;
grant select, insert on public.payment_logs to service_role;

-- Admin order listing filters by status and sorts by date.
create index bookings_status_created_idx on public.bookings (status, created_at desc);

-- ---------------------------------------------------------------------
-- RPC: update_ticket_type — admin edits name / price / total quantity.
-- available_quantity moves by the same delta as total_quantity, so tickets
-- already sold or held stay accounted for. Row lock prevents racing with
-- create_booking.
-- ---------------------------------------------------------------------
create or replace function public.update_ticket_type(
  p_id uuid,
  p_name text,
  p_price numeric,
  p_total_quantity int
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ticket public.ticket_types%rowtype;
  v_sold int;
begin
  if not public.is_admin() then
    raise exception 'NOT_ADMIN' using errcode = '42501';
  end if;

  select * into v_ticket from public.ticket_types where id = p_id for update;
  if not found then
    raise exception 'TICKET_TYPE_NOT_FOUND' using errcode = 'P0002';
  end if;

  v_sold := v_ticket.total_quantity - v_ticket.available_quantity;
  if p_total_quantity < v_sold then
    raise exception 'TOTAL_BELOW_SOLD:%', v_sold using errcode = '22023';
  end if;

  update public.ticket_types
  set name = p_name,
      price = p_price,
      total_quantity = p_total_quantity,
      available_quantity = p_total_quantity - v_sold
  where id = p_id;
end;
$$;

revoke execute on function public.update_ticket_type(uuid, text, numeric, int) from public, anon;
grant execute on function public.update_ticket_type(uuid, text, numeric, int) to authenticated;
