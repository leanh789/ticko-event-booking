-- Table privileges for the Data API roles.
-- New Supabase Cloud projects do not auto-grant new tables to anon/authenticated,
-- so without this every query fails with "permission denied for table ...".
-- RLS (see init migration) still decides WHICH rows each role sees; these grants
-- only allow the statement types that some policy can actually permit.

grant usage on schema public to anon, authenticated;

-- Public catalogue: anyone may read (RLS limits to published events).
grant select on public.events, public.ticket_types to anon, authenticated;

-- Admin CRUD on catalogue (RLS: public.is_admin()).
grant insert, update, delete on public.events, public.ticket_types to authenticated;

-- Profiles: read own / update own name & avatar (RLS blocks role changes).
grant select, update on public.profiles to authenticated;

-- Bookings: read/insert own. Status changes go through SECURITY DEFINER RPCs.
grant select, insert on public.bookings, public.booking_items to authenticated;

-- Helper called inside RLS policies, so both roles must be able to run it.
grant execute on function public.is_admin() to anon, authenticated;
