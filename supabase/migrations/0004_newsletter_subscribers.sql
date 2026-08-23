-- Newsletter subscribers
-- Created for Project Bihar Journal newsletter infrastructure.
-- Dormant: the API stores signups here but no email provider is
-- wired yet. Activate when a domain and provider (e.g. Brevo,
-- Resend, Postmark) are configured.

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  subscribed_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);

-- Index for lookup by email (duplicate prevention)
create index if not exists idx_newsletter_subscribers_email
  on newsletter_subscribers (email);

-- RLS: only service role can read/write (anon can only INSERT via API)
alter table newsletter_subscribers enable row level security;

-- Allow anon INSERT (the API route uses the publishable key)
create policy "Anyone can subscribe"
  on newsletter_subscribers
  for insert
  to anon
  with check (true);

-- No SELECT for anon — subscribers list is admin-only
