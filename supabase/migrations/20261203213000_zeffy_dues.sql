-- Zeffy is the dues processor. The Stripe dues ledger remains for old sessions.
create table public.zeffy_dues_registrations (
  id uuid primary key,
  user_id uuid references auth.users(id) on delete set null,
  membership_year integer not null check (membership_year between 2026 and 2099),
  member_name text not null check (length(member_name) between 2 and 160),
  member_email text not null check (length(member_email) between 3 and 254),
  mailing_address jsonb not null,
  created_at timestamptz not null default now()
);
create index zeffy_dues_registration_user_year_idx on public.zeffy_dues_registrations(user_id, membership_year);
alter table public.zeffy_dues_registrations enable row level security;
revoke all on public.zeffy_dues_registrations from public, anon, authenticated;
grant select, insert on public.zeffy_dues_registrations to service_role;

create table public.zeffy_dues_memberships (
  id text primary key, -- Zeffy's individual membership item, not the entire order
  payment_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  membership_year integer not null check (membership_year between 2026 and 2099),
  amount_cents integer not null check (amount_cents >= 50),
  paid boolean not null,
  verified_at timestamptz not null
);
create index zeffy_dues_member_year_idx on public.zeffy_dues_memberships(user_id, membership_year);
alter table public.zeffy_dues_memberships enable row level security;
revoke all on public.zeffy_dues_memberships from public, anon, authenticated;
grant select, insert, update on public.zeffy_dues_memberships to service_role;

create function public.record_zeffy_dues_memberships(p_rows jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  insert into public.zeffy_dues_memberships as existing
    (id, payment_id, user_id, membership_year, amount_cents, paid, verified_at)
  select id, payment_id, user_id, membership_year, amount_cents, paid, verified_at
  from jsonb_to_recordset(p_rows) as incoming
    (id text, payment_id text, user_id uuid, membership_year integer, amount_cents integer, paid boolean, verified_at timestamptz)
  on conflict (id) do update set paid = excluded.paid, verified_at = excluded.verified_at
    where existing.user_id = excluded.user_id and existing.membership_year = excluded.membership_year;
  if exists (
    select 1 from jsonb_to_recordset(p_rows) as incoming(id text, user_id uuid, membership_year integer)
    join public.zeffy_dues_memberships existing using (id)
    where existing.user_id is distinct from incoming.user_id or existing.membership_year <> incoming.membership_year
  ) then
    raise exception 'Membership item is already linked';
  end if;
end;
$$;
revoke all on function public.record_zeffy_dues_memberships(jsonb) from public, anon, authenticated;
grant execute on function public.record_zeffy_dues_memberships(jsonb) to service_role;
