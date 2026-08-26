-- Migration 0005 — Phase 7 power tools
-- 1) article_revisions: snapshot history for restore (revisions)
-- 2) articles.publish_at: scheduled publishing (lazy-eval promotion)
--
-- Apply in Supabase SQL editor.

-- ---------------------------------------------------------------
-- 1. Revision history
-- ---------------------------------------------------------------

create table if not exists article_revisions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references articles(id) on delete cascade,
  title text not null,
  subtitle text,
  content jsonb,
  origin text not null default 'publish'
    check (origin in ('publish', 'manual', 'pre-restore')),
  created_at timestamptz not null default now()
);

create index if not exists article_revisions_article_idx
  on article_revisions (article_id, created_at desc);

alter table article_revisions enable row level security;

-- Replaced by 0006_phase0_security.sql (SELECT+INSERT only, no FOR ALL).
-- If you already applied this policy, run 0006 to tighten it.
create policy "authenticated manage revisions"
  on article_revisions
  for all
  to authenticated
  using (true)
  with check (true);

-- ---------------------------------------------------------------
-- 2. Scheduled publishing
-- ---------------------------------------------------------------

alter table articles
  add column if not exists publish_at timestamptz;

create index if not exists articles_publish_due_idx
  on articles (publish_at)
  where status = 'draft' and publish_at is not null;
