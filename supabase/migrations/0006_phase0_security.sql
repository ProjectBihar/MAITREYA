-- Migration 0006 — Phase 0 security hardening
--
-- 1) Tighten article_revisions: no anon; authenticated SELECT+INSERT only
--    (history is append-only from the app — no UPDATE/DELETE via API).
-- 2) Canonical revision schema matches 0005_power_tools.sql (not consolidated).
--
-- Requires: articles + article_revisions from 0005 (or equivalent).
-- Does NOT replace full RLS on articles — disable public sign-up in Supabase.

-- ---------------------------------------------------------------------------
-- article_revisions — replace overly broad FOR ALL policy
-- ---------------------------------------------------------------------------

alter table article_revisions enable row level security;

drop policy if exists "authenticated manage revisions" on article_revisions;
drop policy if exists "Admins can read revisions" on article_revisions;
drop policy if exists "Authenticated users can insert revisions" on article_revisions;

-- Anon: no access (revision bodies are editorial snapshots).
-- Authenticated: read + append only — aligns with RevisionsPanel + restore snapshots.

create policy "authenticated read revisions"
  on article_revisions
  for select
  to authenticated
  using (true);

create policy "authenticated insert revisions"
  on article_revisions
  for insert
  to authenticated
  with check (true);

-- ---------------------------------------------------------------------------
-- newsletter_subscribers — ensure anon cannot read the list
-- ---------------------------------------------------------------------------

drop policy if exists "Anyone can subscribe" on newsletter_subscribers;

create policy "anon subscribe only"
  on newsletter_subscribers
  for insert
  to anon
  with check (true);
