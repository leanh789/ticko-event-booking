-- =====================================================================
-- PayOS payment integration.
-- Replaces the MVP mock payment: a booking becomes `paid` only after the
-- server has verified the payment with PayOS (signed webhook or a direct
-- PayOS API lookup), using the service_role key. Users can no longer mark
-- their own bookings as paid.
-- =====================================================================

alter table public.bookings
  add column payment_order_code bigint unique,
  add column payment_link_id text,
  add column payment_checkout_url text,
  add column payment_expires_at timestamptz,
  add column payment_reference text,
  add column paid_at timestamptz;

-- The mock payment let any signed-in user mark their own booking as paid.
drop function if exists public.mock_pay_booking(uuid);

-- ---------------------------------------------------------------------
-- RPC: confirm_booking_payment — called ONLY by the server (service_role)
-- after PayOS has confirmed the money arrived. Idempotent: PayOS may retry
-- the webhook, and the return-page sync may race with it.
-- Returns: PAID | ALREADY_PAID | NOT_FOUND | BOOKING_CANCELLED | AMOUNT_MISMATCH
-- ---------------------------------------------------------------------
create or replace function public.confirm_booking_payment(
  p_order_code bigint,
  p_amount numeric,
  p_reference text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
begin
  select * into v_booking
  from public.bookings
  where payment_order_code = p_order_code
  for update;

  if not found then
    return 'NOT_FOUND';
  end if;

  if v_booking.status = 'paid' then
    return 'ALREADY_PAID';
  end if;

  if v_booking.status = 'cancelled' then
    -- Money arrived for a booking whose tickets were already released:
    -- needs a manual refund.
    return 'BOOKING_CANCELLED';
  end if;

  if p_amount < v_booking.total_amount then
    return 'AMOUNT_MISMATCH';
  end if;

  update public.bookings
  set status = 'paid',
      qr_code = 'EVT-' || replace(gen_random_uuid()::text, '-', ''),
      payment_reference = p_reference,
      paid_at = now()
  where id = v_booking.id;

  return 'PAID';
end;
$$;

revoke execute on function public.confirm_booking_payment(bigint, numeric, text)
  from public, anon, authenticated;
grant execute on function public.confirm_booking_payment(bigint, numeric, text) to service_role;

-- The server reads bookings and stores the payment link with the service_role key.
grant usage on schema public to service_role;
grant select, update on public.bookings to service_role;
grant select on public.booking_items, public.ticket_types, public.events to service_role;
