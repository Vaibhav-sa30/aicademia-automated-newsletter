-- Idempotent per-subscriber newsletter delivery tracking.
-- Run once in the Supabase SQL Editor before enabling the updated newsletter cron.

create table if not exists public.newsletter_deliveries (
    id uuid primary key default gen_random_uuid(),
    edition_number integer not null,
    email text not null,
    sent_at timestamptz not null default timezone('utc'::text, now()),
    constraint newsletter_deliveries_edition_email_key
        unique (edition_number, email)
);

alter table public.newsletter_deliveries enable row level security;
