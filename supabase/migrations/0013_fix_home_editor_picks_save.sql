-- Migration 0013 — make the curated-picks replacement compatible with Supabase
--
-- Supabase rejects broad DELETE statements issued through this RPC. The bounded
-- predicate is equivalent to replacing the full eight-slot collection, while
-- remaining explicit about the rows the function is allowed to remove.

create or replace function public.set_home_editor_picks(p_article_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := coalesce(cardinality(p_article_ids), 0);
  v_distinct_count integer;
  v_published_count integer;
begin
  if not public.is_maitreya_admin() then
    raise exception 'administrator claim required' using errcode = '42501';
  end if;

  -- Empty hides the collection. A visible collection must have 3–8 picks.
  if v_count not in (0, 3, 4, 5, 6, 7, 8) then
    raise exception 'choose either zero or three to eight Editor''s Picks'
      using errcode = '22023';
  end if;

  select count(distinct picked.id)
    into v_distinct_count
    from unnest(coalesce(p_article_ids, '{}'::uuid[])) as picked(id);

  if v_distinct_count <> v_count then
    raise exception 'an article can only appear once in Editor''s Picks'
      using errcode = '22023';
  end if;

  select count(*) into v_published_count
    from public.articles
   where id = any(coalesce(p_article_ids, '{}'::uuid[]))
     and status = 'published';

  if v_published_count <> v_count then
    raise exception 'Editor''s Picks must all be published articles'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.articles
    where id = any(coalesce(p_article_ids, '{}'::uuid[]))
      and featured = true
      and editorial_order = 1
  ) then
    raise exception 'the homepage lead cannot be an Editor''s Pick'
      using errcode = '22023';
  end if;

  delete from public.home_editor_picks
   where position between 1 and 8;

  insert into public.home_editor_picks (position, article_id)
  select ordinality::smallint, article_id
    from unnest(coalesce(p_article_ids, '{}'::uuid[])) with ordinality
      as picks(article_id, ordinality);
end;
$$;
