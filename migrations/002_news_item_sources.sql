-- Preserve the origin of each item collected by the curation pipeline.
alter table public.news_items
    add column if not exists source_name text,
    add column if not exists source_url text;

create index if not exists news_items_source_name_idx
    on public.news_items (source_name);
