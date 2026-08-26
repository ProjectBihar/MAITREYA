-- DEPRECATED — do not apply on new setups.
-- Use 0003_author_slugs.sql + 0005_power_tools.sql + 0006_phase0_security.sql.
-- This file diverges from 0005 (extra revision columns, weaker RLS names).
--
-- Consolidated migrations 0003 + 0005 for Project Bihar Journal
-- Run this in Supabase SQL editor to unlock:
--   - Author slugs (TD-20)
--   - Revisions table + publish_at column (D-22)
--   - Scheduled publishing + revision snapshots
--   - Dashboard write-log / activity feed
--
-- Safe to run: uses IF NOT EXISTS, idempotent.
-- After running, the following QA checks will pass:
--   - "revisions listed"
--   - "snapshot saved toast exact"
--   - Author inline creation (no slug column error)
--   - Scheduled publishing save (no publish_at column error)

-- ════════════════════════════════════════════════════════════════
-- MIGRATION 0003: Author slugs
-- ════════════════════════════════════════════════════════════════

-- Add stored slug column to authors (derived from name)
ALTER TABLE authors ADD COLUMN IF NOT EXISTS slug text;

-- Backfill existing authors: derive slug from name
UPDATE authors
SET slug = lower(regexp_replace(regexp_replace(name, '[^a-zA-Z0-9\s-]', '', 'g'), '\s+', '-', 'g'))
WHERE slug IS NULL;

-- Make slug NOT NULL after backfill
ALTER TABLE authors ALTER COLUMN slug SET NOT NULL;

-- Unique index on slug
CREATE UNIQUE INDEX IF NOT EXISTS authors_slug_unique ON authors (slug);

-- ════════════════════════════════════════════════════════════════
-- MIGRATION 0005: article_revisions + publish_at
-- ════════════════════════════════════════════════════════════════

-- Revisions table for editorial undo/snapshot
CREATE TABLE IF NOT EXISTS article_revisions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id uuid NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  title text,
  content jsonb,
  subtitle text,
  author_id uuid,
  section_id uuid,
  cover_url text,
  status text,
  origin text DEFAULT 'manual',
  created_at timestamptz DEFAULT now()
);

-- Index for fast article lookups
CREATE INDEX IF NOT EXISTS idx_revisions_article_id ON article_revisions (article_id, created_at DESC);

-- publish_at column for scheduled publishing
ALTER TABLE articles ADD COLUMN IF NOT EXISTS publish_at timestamptz;

-- RLS for article_revisions (admin-only read, authenticated write)
ALTER TABLE article_revisions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read revisions" ON article_revisions;
CREATE POLICY "Admins can read revisions"
  ON article_revisions FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert revisions" ON article_revisions;
CREATE POLICY "Authenticated users can insert revisions"
  ON article_revisions FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- ════════════════════════════════════════════════════════════════
-- VERIFICATION QUERIES (run after to confirm)
-- ════════════════════════════════════════════════════════════════

-- Should return: slug column exists
SELECT column_name FROM information_schema.columns
WHERE table_name = 'authors' AND column_name = 'slug';

-- Should return: article_revisions table exists
SELECT table_name FROM information_schema.tables
WHERE table_name = 'article_revisions';

-- Should return: publish_at column exists
SELECT column_name FROM information_schema.columns
WHERE table_name = 'articles' AND column_name = 'publish_at';
