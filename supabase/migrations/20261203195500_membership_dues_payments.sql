-- The dues ledger is the source of truth for a signed-in member's paid year.
-- Browser roles must never read or write payer addresses or payment status.
create table public.membership_dues_payments (
  stripe_checkout_session_id text primary key,
  stripe_payment_intent_id text unique,
  membership_year integer not null check (membership_year between 2026 and 2099),
  amount_cents integer not null check (amount_cents >= 50),
  user_id uuid references auth.users (id) on delete set null,
  payer_name text not null,
  payer_email text not null,
  billing_address jsonb not null,
  recorded_at timestamptz not null default now()
);
create index membership_dues_payments_user_year_idx
  on public.membership_dues_payments (user_id, membership_year)
  where user_id is not null;
alter table public.membership_dues_payments enable row level security;
revoke all on table public.membership_dues_payments from public, anon, authenticated;
grant select, insert, update on table public.membership_dues_payments to service_role;
