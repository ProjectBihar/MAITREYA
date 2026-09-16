-- Migration 0011 — curated homepage Editor's Picks
--
-- This collection is independent from articles.featured/editorial_order,
-- which continue to own the lead and supporting homepage positions.

-- Some existing MAITREYA databases predate migration 0010. Define the
-- database-level admin guard here as well, so this migration is self-contained.
create or replace function public.is_maitreya_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'maitreya_admin')::boolean,
    false
  );
$$;

revoke all on function public.is_maitreya_admin() from public;
grant execute on function public.is_maitreya_admin() to authenticated;

create table if not exists public.home_editor_picks (
  position smallint primary key,
  article_id uuid not null unique references public.articles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint home_editor_picks_position_range check (position between 1 and 8)
);

alter table public.home_editor_picks enable row level security;

drop policy if exists "Public reads published editor picks" on public.home_editor_picks;
create policy "Public reads published editor picks"
  on public.home_editor_picks for select to anon, authenticated
  using (
    exists (
      select 1
      from public.articles
      where articles.id = home_editor_picks.article_id
        and articles.status = 'published'
    )
  );

drop policy if exists "Maitreya admin manages editor picks" on public.home_editor_picks;
create policy "Maitreya admin manages editor picks"
  on public.home_editor_picks for all to authenticated
  using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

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

  delete from public.home_editor_picks;

  insert into public.home_editor_picks (position, article_id)
  select ordinality::smallint, article_id
    from unnest(coalesce(p_article_ids, '{}'::uuid[])) with ordinality
      as picks(article_id, ordinality);
end;
$$;

revoke all on function public.set_home_editor_picks(uuid[]) from public;
grant execute on function public.set_home_editor_picks(uuid[]) to authenticated;

create or replace function public.remove_home_editor_pick_when_article_becomes_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.featured = true and new.editorial_order = 1 then
    delete from public.home_editor_picks where article_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists remove_home_editor_pick_when_article_becomes_lead on public.articles;
create trigger remove_home_editor_pick_when_article_becomes_lead
  after insert or update of featured, editorial_order on public.articles
  for each row execute function public.remove_home_editor_pick_when_article_becomes_lead();
