-- NegotiateMyRent — initial schema
create extension if not exists "pgcrypto";

-- ─── leads ──────────────────────────────────────────────────────────────────
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  zip text not null,
  property_type text not null check (property_type in ('apartment','condo','single_family','townhome')),
  current_rent numeric not null,
  proposed_rent numeric not null,
  lease_end date,
  tenure_months int,
  leverage_score int,
  route text not null default 'full' check (route in ('full','small_increase','rent_regulated')),
  created_at timestamptz not null default now()
);
create index if not exists leads_email_idx on leads (email);

-- ─── orders ─────────────────────────────────────────────────────────────────
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id),
  email text not null,
  stripe_payment_intent text,
  product text not null check (product in ('kit','diy')),
  bump_purchased boolean not null default false,
  upsell1 boolean not null default false,
  radar_sub_id text,
  amount_total int not null, -- cents
  status text not null default 'paid' check (status in ('paid','refunded','failed')),
  rent_regulated boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists orders_email_idx on orders (email);

-- ─── kit_requests ───────────────────────────────────────────────────────────
create table if not exists kit_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  intake jsonb,
  research jsonb not null default '{}'::jsonb,
  letter_text text,
  letter_versions jsonb not null default '[]'::jsonb,
  status text not null default 'research_pending'
    check (status in ('research_pending','research_done','letter_drafted','in_review','delivered')),
  sla_deadline timestamptz,
  delivered_at timestamptz,
  rent_regulated boolean not null default false,
  validator_flags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists kit_requests_status_idx on kit_requests (status);

-- ─── claims ─────────────────────────────────────────────────────────────────
create table if not exists claims (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  evidence_url text,
  evidence_text text,
  proposed_increase numeric not null,
  final_increase numeric not null,
  sent_letter_confirmed boolean not null default false,
  eligible_auto boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','denied')),
  resolution_note text,
  created_at timestamptz not null default now()
);

-- ─── market_cache ───────────────────────────────────────────────────────────
create table if not exists market_cache (
  zip text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);

-- ─── rent_regulated_zips ────────────────────────────────────────────────────
-- zip may be a full 5-digit zip or a 3-digit prefix covering a jurisdiction.
create table if not exists rent_regulated_zips (
  zip text primary key,
  jurisdiction text not null,
  note text
);

-- ─── events (funnel analytics) ──────────────────────────────────────────────
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  lead_id uuid,
  name text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists events_name_idx on events (name);
create index if not exists events_created_idx on events (created_at);

-- ─── savings_log (powers landing-page counter) ──────────────────────────────
create table if not exists savings_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  monthly_savings numeric not null,
  annual_savings numeric not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─── storage bucket for uploads + generated PDFs ────────────────────────────
insert into storage.buckets (id, name, public)
values ('kits', 'kits', false)
on conflict (id) do nothing;

-- ─── RLS ────────────────────────────────────────────────────────────────────
-- Public (anon) may insert leads + events only. All reads and every other
-- write go through the service role (server-side). Customer access to kits
-- is via HMAC-signed links verified server-side — no row-level customer auth.
alter table leads enable row level security;
alter table orders enable row level security;
alter table kit_requests enable row level security;
alter table claims enable row level security;
alter table market_cache enable row level security;
alter table rent_regulated_zips enable row level security;
alter table events enable row level security;
alter table savings_log enable row level security;

create policy "anon can insert leads" on leads
  for insert to anon with check (true);
create policy "anon can insert events" on events
  for insert to anon with check (true);
create policy "anyone can read regulated zips" on rent_regulated_zips
  for select to anon, authenticated using (true);

-- Admin (authenticated Supabase user) read access for the dashboard.
create policy "authenticated read leads" on leads for select to authenticated using (true);
create policy "authenticated read orders" on orders for select to authenticated using (true);
create policy "authenticated read kit_requests" on kit_requests for select to authenticated using (true);
create policy "authenticated read claims" on claims for select to authenticated using (true);
create policy "authenticated read events" on events for select to authenticated using (true);
create policy "authenticated read savings" on savings_log for select to authenticated using (true);
