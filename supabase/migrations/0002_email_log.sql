-- Tracks sent emails for sequence idempotency (mock mode uses its own outbox).
create table if not exists email_log (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  template text not null,
  related_id text,
  created_at timestamptz not null default now()
);
create index if not exists email_log_template_idx on email_log (template, related_id);
alter table email_log enable row level security;
