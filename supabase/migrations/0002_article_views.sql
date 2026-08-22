-- Migration 0002 — article view counting (Phase 2, "Most Read")
--
-- Apply in Supabase SQL editor (or `supabase db push` once CLI is set up).
-- Until applied, the public site gracefully falls back to recency-based
-- Most Read (see app/page.tsx).

alter table articles
  add column if not exists view_count bigint not null default 0;

create index if not exists articles_view_count_idx
  on articles (view_count desc)
  where status = 'published';

create or replace function increment_article_views(p_slug text)
returns void
language sql
security definer
set search_path = public
as $$
  update articles
     set view_count = view_count + 1
   where slug = p_slug
     and status = 'published';
$$;

-- Anyone may record a view; only the counter is touched.
grant execute on function increment_article_views(text) to anon, authenticated;
