-- Migration 0003 — OPTIONAL: stable author slugs (TD-20)
--
-- Author pages currently resolve /authors/<slugified-name> at runtime.
-- This migration adds a stored, unique slug so URLs survive renames.
-- The application already prefers a stored slug when present, so this
-- can be applied at any time without code changes.
--
-- v2: collision resolution rewritten as a single self-contained UPDATE
-- (the previous GROUP BY form was invalid SQL — caught by the founder
-- in the SQL editor). Idempotent: safe to re-run after partial failure,
-- though the Supabase SQL editor rolls the whole script back on error.

alter table authors
  add column if not exists slug text unique;

update authors
   set slug = lower(regexp_replace(trim(name), '[^\w\s-]', '', 'g'))
 where slug is null;

-- Make any duplicates unique by suffixing the id tail.
update authors
   set slug = slug || '-' || right(id::text, 6)
 where slug in (
   select slug from authors group by slug having count(*) > 1
 );

create index if not exists authors_slug_idx on authors (slug);
