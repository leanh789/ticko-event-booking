-- =====================================================================
-- Event Booking Platform — initial schema
-- Tables, RLS policies and the overselling-safe booking RPC.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.user_role as enum ('user', 'admin');
create type public.event_status as enum ('draft', 'published', 'cancelled');
create type public.booking_status as enum ('pending', 'paid', 'cancelled');

-- ---------------------------------------------------------------------
-- profiles (extends auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

-- Auto-create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper used by RLS policies. SECURITY DEFINER avoids recursive RLS on profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- events
-- ---------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  location text not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  banner_url text,
  category text not null,
  status public.event_status not null default 'draft',
  created_at timestamptz not null default now(),
  constraint events_time_check check (end_time > start_time)
);

create index events_status_start_idx on public.events (status, start_time);
create index events_category_idx on public.events (category);

-- ---------------------------------------------------------------------
-- ticket_types
-- ---------------------------------------------------------------------
create table public.ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  price numeric(12, 2) not null check (price >= 0),
  total_quantity int not null check (total_quantity >= 0),
  available_quantity int not null check (available_quantity >= 0),
  constraint ticket_types_qty_check check (available_quantity <= total_quantity)
);

create index ticket_types_event_idx on public.ticket_types (event_id);

-- ---------------------------------------------------------------------
-- bookings
-- ---------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete restrict,
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  status public.booking_status not null default 'pending',
  qr_code text,
  created_at timestamptz not null default now()
);

create index bookings_user_idx on public.bookings (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- booking_items
-- ---------------------------------------------------------------------
create table public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  ticket_type_id uuid not null references public.ticket_types (id) on delete restrict,
  quantity int not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0)
);

create index booking_items_booking_idx on public.booking_items (booking_id);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.ticket_types enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;

-- profiles ------------------------------------------------------------
create policy "profiles: read own or admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

-- Users may edit their name/avatar but never their role.
create policy "profiles: update own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- events --------------------------------------------------------------
create policy "events: public read published"
  on public.events for select
  using (status = 'published' or public.is_admin());

create policy "events: admin insert"
  on public.events for insert
  with check (public.is_admin());

create policy "events: admin update"
  on public.events for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "events: admin delete"
  on public.events for delete
  using (public.is_admin());

-- ticket_types --------------------------------------------------------
create policy "ticket_types: public read for published events"
  on public.ticket_types for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = ticket_types.event_id and e.status = 'published'
    )
  );

create policy "ticket_types: admin insert"
  on public.ticket_types for insert
  with check (public.is_admin());

create policy "ticket_types: admin update"
  on public.ticket_types for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "ticket_types: admin delete"
  on public.ticket_types for delete
  using (public.is_admin());

-- bookings ------------------------------------------------------------
create policy "bookings: read own"
  on public.bookings for select
  using (auth.uid() = user_id or public.is_admin());

create policy "bookings: insert own"
  on public.bookings for insert
  with check (auth.uid() = user_id);

-- booking_items -------------------------------------------------------
create policy "booking_items: read own"
  on public.booking_items for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.bookings b
      where b.id = booking_items.booking_id and b.user_id = auth.uid()
    )
  );

create policy "booking_items: insert own"
  on public.booking_items for insert
  with check (
    exists (
      select 1 from public.bookings b
      where b.id = booking_items.booking_id and b.user_id = auth.uid()
    )
  );

-- =====================================================================
-- RPC: create_booking — atomic stock check + decrement (anti-overselling)
--
-- p_items: [{ "ticket_type_id": uuid, "quantity": int }, ...]
-- Runs in a single transaction. Ticket rows are locked with FOR UPDATE so
-- concurrent bookings for the same ticket type are serialized.
-- =====================================================================
create or replace function public.create_booking(
  p_event_id uuid,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_booking_id uuid;
  v_total numeric(12, 2) := 0;
  v_item jsonb;
  v_ticket public.ticket_types%rowtype;
  v_qty int;
begin
  if v_user_id is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.events
    where id = p_event_id and status = 'published' and end_time > now()
  ) then
    raise exception 'EVENT_NOT_AVAILABLE' using errcode = 'P0002';
  end if;

  insert into public.bookings (user_id, event_id, total_amount, status)
  values (v_user_id, p_event_id, 0, 'pending')
  returning id into v_booking_id;

  -- Lock in a deterministic order to avoid deadlocks between concurrent carts.
  for v_item in
    select value from jsonb_array_elements(p_items)
    order by value ->> 'ticket_type_id'
  loop
    v_qty := (v_item ->> 'quantity')::int;

    if v_qty is null or v_qty <= 0 or v_qty > 20 then
      raise exception 'INVALID_QUANTITY' using errcode = '22023';
    end if;

    select * into v_ticket
    from public.ticket_types
    where id = (v_item ->> 'ticket_type_id')::uuid
      and event_id = p_event_id
    for update;

    if not found then
      raise exception 'TICKET_TYPE_NOT_FOUND' using errcode = 'P0002';
    end if;

    if v_ticket.available_quantity < v_qty then
      raise exception 'SOLD_OUT:%', v_ticket.name using errcode = 'P0001';
    end if;

    update public.ticket_types
    set available_quantity = available_quantity - v_qty
    where id = v_ticket.id;

    insert into public.booking_items (booking_id, ticket_type_id, quantity, unit_price)
    values (v_booking_id, v_ticket.id, v_qty, v_ticket.price);

    v_total := v_total + v_ticket.price * v_qty;
  end loop;

  update public.bookings set total_amount = v_total where id = v_booking_id;

  return v_booking_id;
end;
$$;

-- =====================================================================
-- RPC: mock_pay_booking — MVP payment stub. Marks the caller's own pending
-- booking as paid and issues a QR token. Replace with a payment webhook.
-- =====================================================================
create or replace function public.mock_pay_booking(p_booking_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_qr text;
begin
  v_qr := 'EVT-' || replace(gen_random_uuid()::text, '-', '');

  update public.bookings
  set status = 'paid', qr_code = v_qr
  where id = p_booking_id
    and user_id = auth.uid()
    and status = 'pending';

  if not found then
    raise exception 'BOOKING_NOT_PAYABLE' using errcode = 'P0002';
  end if;

  return v_qr;
end;
$$;

-- =====================================================================
-- RPC: cancel_booking — cancel own pending booking and release stock.
-- =====================================================================
create or replace function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item record;
begin
  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id
    and user_id = auth.uid()
    and status = 'pending';

  if not found then
    raise exception 'BOOKING_NOT_CANCELLABLE' using errcode = 'P0002';
  end if;

  for v_item in
    select ticket_type_id, quantity from public.booking_items
    where booking_id = p_booking_id
    order by ticket_type_id
  loop
    update public.ticket_types
    set available_quantity = available_quantity + v_item.quantity
    where id = v_item.ticket_type_id;
  end loop;
end;
$$;

-- Only signed-in users may call booking RPCs.
revoke execute on function public.create_booking(uuid, jsonb) from public, anon;
revoke execute on function public.mock_pay_booking(uuid) from public, anon;
revoke execute on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.create_booking(uuid, jsonb) to authenticated;
grant execute on function public.mock_pay_booking(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
