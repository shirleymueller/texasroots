-- Texas Roots direct bookings. Run once in Supabase → SQL Editor.
create extension if not exists btree_gist;
create extension if not exists pgcrypto;

create table if not exists public.bookings (
  id                     uuid primary key default gen_random_uuid(),
  guest_name             text not null,
  guest_email            text not null,
  guest_phone            text,
  check_in               date not null,
  check_out              date not null,
  guests                 integer not null check (guests between 1 and 20),
  pets                   integer not null default 0 check (pets >= 0),
  pet_details            text,
  notes                  text,
  total_amount           integer not null,          -- cents, includes tax
  tax_amount             integer not null default 0, -- cents (state + city lodging tax)
  price_breakdown        jsonb,
  stripe_session_id      text unique,
  stripe_payment_intent  text,
  status                 text not null default 'pending'
                         check (status in ('pending', 'confirmed', 'cancelled', 'expired')),
  hold_expires_at        timestamptz,
  source                 text not null default 'direct',
  created_at             timestamptz not null default now(),
  confirmed_at           timestamptz,
  check (check_out > check_in),
  -- Hard guarantee: two live direct bookings can never overlap.
  constraint bookings_no_overlap exclude using gist (
    daterange(check_in, check_out, '[)') with &&
  ) where (status in ('pending', 'confirmed'))
);

create index if not exists bookings_dates_idx on public.bookings (check_in, check_out);
create index if not exists bookings_status_idx on public.bookings (status);

-- Lock the table down: only the server (service-role key) can read or write.
alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;
