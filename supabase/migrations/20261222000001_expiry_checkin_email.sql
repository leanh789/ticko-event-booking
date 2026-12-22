-- =====================================================================
-- Issues #6, #7, #8:
--   * expire_booking(): tự huỷ đơn pending quá hạn và trả vé về kho (cron).
--   * bookings.checked_in_at + check_in_booking(): soát vé tại cửa.
--   * bookings.ticket_emailed_at: đánh dấu đã gửi email vé (chống gửi trùng).
-- =====================================================================

alter table public.bookings
  add column if not exists checked_in_at timestamptz,
  add column if not exists ticket_emailed_at timestamptz;

-- Quick lookup of old pending bookings for the expiry cron.
create index if not exists bookings_pending_created_idx
  on public.bookings (created_at)
  where status = 'pending';

-- ---------------------------------------------------------------------
-- RPC: expire_booking — service_role only (called by the cron route AFTER
-- the PayOS link was verified unpaid / cancelled). Cancels a pending
-- booking and returns its tickets to stock, atomically.
-- p_expected_order_code = the payment_order_code the caller verified with
-- PayOS (null if the booking had no link).
-- Returns: EXPIRED | NOT_PENDING | NOT_FOUND | CHANGED
-- ---------------------------------------------------------------------
create or replace function public.expire_booking(
  p_booking_id uuid,
  p_expected_order_code bigint default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.booking_status;
  v_order_code bigint;
  v_item record;
begin
  select status, payment_order_code into v_status, v_order_code
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    return 'NOT_FOUND';
  end if;

  if v_status <> 'pending' then
    return 'NOT_PENDING';
  end if;

  -- startPayment may have created a NEW link after the cron checked the old
  -- one: never cancel a booking whose payment link changed meanwhile.
  if v_order_code is distinct from p_expected_order_code then
    return 'CHANGED';
  end if;

  update public.bookings set status = 'cancelled' where id = p_booking_id;

  for v_item in
    select ticket_type_id, quantity from public.booking_items
    where booking_id = p_booking_id
    order by ticket_type_id
  loop
    update public.ticket_types
    set available_quantity = available_quantity + v_item.quantity
    where id = v_item.ticket_type_id;
  end loop;

  return 'EXPIRED';
end;
$$;

revoke execute on function public.expire_booking(uuid, bigint) from public, anon, authenticated;
grant execute on function public.expire_booking(uuid, bigint) to service_role;

grant update on public.ticket_types to service_role;

-- ---------------------------------------------------------------------
-- RPC: check_in_booking — admin only. Marks a paid ticket as used.
-- The single conditional UPDATE is the atomic guard: two scanners hitting
-- the same QR at once → exactly one gets OK, the other ALREADY_USED.
-- Returns jsonb { status, booking_id, event_title, buyer_name, items,
-- total_amount, checked_in_at } with status:
--   OK | ALREADY_USED | NOT_PAID | NOT_FOUND | FORBIDDEN
-- ---------------------------------------------------------------------
create or replace function public.check_in_booking(p_qr_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_booking public.bookings%rowtype;
  v_status text;
begin
  if not public.is_admin() then
    return jsonb_build_object('status', 'FORBIDDEN');
  end if;

  update public.bookings
  set checked_in_at = now()
  where qr_code = p_qr_code
    and status = 'paid'
    and checked_in_at is null
  returning id into v_id;

  if v_id is not null then
    v_status := 'OK';
  else
    select * into v_booking from public.bookings where qr_code = p_qr_code;
    if not found then
      return jsonb_build_object('status', 'NOT_FOUND');
    end if;
    v_status := case when v_booking.status = 'paid' then 'ALREADY_USED' else 'NOT_PAID' end;
  end if;

  select * into v_booking
  from public.bookings
  where qr_code = p_qr_code;

  return jsonb_build_object(
    'status', v_status,
    'booking_id', v_booking.id,
    'total_amount', v_booking.total_amount,
    'checked_in_at', v_booking.checked_in_at,
    'event_title', (select e.title from public.events e where e.id = v_booking.event_id),
    'buyer_name', (select p.full_name from public.profiles p where p.id = v_booking.user_id),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'quantity', i.quantity))
      from public.booking_items i
      join public.ticket_types t on t.id = i.ticket_type_id
      where i.booking_id = v_booking.id
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.check_in_booking(text) from public, anon;
grant execute on function public.check_in_booking(text) to authenticated;
