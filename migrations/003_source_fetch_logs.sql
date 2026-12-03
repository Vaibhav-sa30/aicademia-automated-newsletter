-- Record source-level health for each curation run.
create table if not exists public.source_fetch_logs (
    id uuid primary key default gen_random_uuid(),
    source_name text not null,
    source_url text not null,
    attempted_at timestamptz not null default timezone('utc'::text, now()),
    status text not null check (status in ('success', 'error')),
    item_count integer not null default 0,
    error_message text
);

create index if not exists source_fetch_logs_source_attempted_idx
    on public.source_fetch_logs (source_name, attempted_at desc);
