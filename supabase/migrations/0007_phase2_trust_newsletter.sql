-- Phase 2: newsletter tokens, article SEO/corrections, send idempotency
-- Apply in Supabase SQL editor after 0006.

-- Newsletter double opt-in + unsubscribe links
alter table newsletter_subscribers
  add column if not exists confirm_token text,
  add column if not exists unsubscribe_token text;

create unique index if not exists newsletter_subscribers_confirm_token_idx
  on newsletter_subscribers (confirm_token)
  where confirm_token is not null;

create unique index if not exists newsletter_subscribers_unsubscribe_token_idx
  on newsletter_subscribers (unsubscribe_token)
  where unsubscribe_token is not null;

-- Article SEO dek + corrections (separate from standfirst)
alter table articles
  add column if not exists meta_description text,
  add column if not exists corrected_note text,
  add column if not exists updated_at timestamptz;

-- One send-on-publish per article (idempotent)
create table if not exists newsletter_article_sends (
  article_id uuid primary key references articles(id) on delete cascade,
  sent_at timestamptz not null default now()
);

alter table newsletter_article_sends enable row level security;
