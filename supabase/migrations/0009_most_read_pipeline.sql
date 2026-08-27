-- Migration 0009 — Most Read pipeline (unique views per reader per day)
--
-- view_count remains the ranking column (fast ORDER BY).
-- article_view_receipts stops refresh/spam from inflating that column:
-- one increment per (article, hashed viewer, UTC day).
--
-- Apply in Supabase SQL editor after 0002_article_views.sql.
-- Until applied, /api/views falls back to increment_article_views.

alter table articles
  add column if not exists view_count bigint not null default 0;

create index if not exists articles_view_count_idx
  on articles (view_count desc)
  where status = 'published';

create table if not exists article_view_receipts (
  article_id uuid not null references articles (id) on delete cascade,
  viewer_key text not null,
  counted_on date not null default (timezone('utc', now()))::date,
  created_at timestamptz not null default now(),
  primary key (article_id, viewer_key, counted_on)
);

alter table article_view_receipts enable row level security;

-- No policies: PostgREST cannot read or write receipts. Only the definer RPC can.

create or replace function record_article_view(p_slug text, p_viewer_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_counted_on date := (timezone('utc', now()))::date;
  v_inserted int;
begin
  if p_slug is null
     or length(trim(p_slug)) = 0
     or p_viewer_key is null
     or length(p_viewer_key) < 32 then
    return false;
  end if;

  select id
    into v_id
    from articles
   where slug = trim(p_slug)
     and status = 'published';

  if v_id is null then
    return false;
  end if;

  insert into article_view_receipts (article_id, viewer_key, counted_on)
  values (v_id, p_viewer_key, v_counted_on)
  on conflict do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    return false;
  end if;

  update articles
     set view_count = view_count + 1
   where id = v_id;

  return true;
end;
$$;

grant execute on function record_article_view(text, text) to anon, authenticated;
