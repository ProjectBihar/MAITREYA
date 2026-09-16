-- 0020: align Editor's Picks with the automatic newest-published homepage lead.
-- No article or pick rows are rewritten.
begin;

create or replace function public.set_home_editor_picks(p_article_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := coalesce(cardinality(p_article_ids), 0);
  v_distinct_count integer;
  v_published_count integer;
  v_lead_id uuid;
begin
  if not public.is_maitreya_admin() then
    raise exception 'administrator claim required' using errcode = '42501';
  end if;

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

  select id into v_lead_id
    from public.articles
   where status = 'published'
   order by published_at desc nulls last, created_at desc, id desc
   limit 1;

  if v_lead_id = any(coalesce(p_article_ids, '{}'::uuid[])) then
    raise exception 'the newest published article leads the homepage and cannot be an Editor''s Pick'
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

revoke all on function public.set_home_editor_picks(uuid[]) from public, anon;
grant execute on function public.set_home_editor_picks(uuid[]) to authenticated;

drop trigger if exists remove_home_editor_pick_when_article_becomes_lead on public.articles;
drop function if exists public.remove_home_editor_pick_when_article_becomes_lead();

commit;
