# Supabase Setup Guide

To enable email storage and the auto-mailing system, follow these steps:

### 1. Create Supabase Table
Run the following SQL in your Supabase SQL Editor:

```sql
-- Create subscribers table if it doesn't exist
create table if not exists public.subscribers (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create table for curated news items
create table if not exists public.news_items (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  url text unique not null,
  summary text,
  topic text,
  quality_score float default 0,
  published_at timestamp with time zone,
  status text default 'draft', -- 'draft', 'published'
  type text default 'paper', -- 'paper', 'news', 'article'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create table for sent editions (Archives)
create table if not exists public.editions (
  id uuid default gen_random_uuid() primary key,
  edition_number int not null,
  title text not null,
  content jsonb not null, -- Stores the highlights/summaries
  sent_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS (Recommended)
alter table public.subscribers enable row level security;
alter table public.news_items enable row level security;
alter table public.editions enable row level security;

-- Create policies to allow the service role to manage everything
create policy "Enable all access for service role" on public.subscribers using (true) with check (true);
create policy "Enable all access for service role" on public.news_items using (true) with check (true);
create policy "Enable all access for service role" on public.editions using (true) with check (true);

-- Create policy to allow public to read archives
create policy "Allow public read access to editions" on public.editions for select using (true);
```

### 2. Configure Environment Variables
Create a `.env` file in your root directory (and add these to Vercel dashboard):

```env
# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Mailing (Gmail SMTP)
SENDER_EMAIL=your_gmail@gmail.com
SENDER_PASSWORD=your_app_password

# AI Content Agent (OpenAI/Anthropic)
LLM_API_KEY=your_api_key
```

> [!IMPORTANT]
> For Gmail, you must use an **App Password**, not your regular password.
