-- Milestone 7: tracking layer + city pages

-- ─── settings (admin-managed config, no deploys needed) ─────────────────────
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table settings enable row level security;

-- ─── tracking_log (server-side conversion send results) ─────────────────────
create table if not exists tracking_log (
  id uuid primary key default gen_random_uuid(),
  platform text not null,      -- meta | tiktok | ga4
  event_name text not null,
  status text not null,        -- sent | error | skipped
  response_summary text,
  created_at timestamptz not null default now()
);
create index if not exists tracking_log_created_idx on tracking_log (created_at desc);
alter table tracking_log enable row level security;
create policy "authenticated read tracking_log" on tracking_log for select to authenticated using (true);

-- ─── attribution columns ────────────────────────────────────────────────────
alter table leads add column if not exists attribution jsonb;
alter table orders add column if not exists attribution jsonb;

-- ─── city_pages (programmatic SEO) ──────────────────────────────────────────
create table if not exists city_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  city text not null,
  state text not null,
  status text not null default 'draft' check (status in ('draft','published')),
  hero_zip_list jsonb not null default '[]'::jsonb,
  market_data jsonb not null default '{}'::jsonb,
  generated_content jsonb not null default '{}'::jsonb,
  content_version int not null default 0,
  quality_score int,
  last_data_refresh timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table city_pages enable row level security;
create policy "anyone can read published city pages" on city_pages
  for select to anon, authenticated using (status = 'published');
