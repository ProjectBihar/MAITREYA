-- Editorial invariants that the browser UI alone cannot guarantee.
-- The four historical published rows with unknown publication dates are
-- deliberately untouched. Their real dates must be established separately.
begin;

create or replace function public.guard_article_editorial_state()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  first_publication boolean;
begin
  first_publication := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    first_publication := old.status is distinct from 'published';
  end if;
  if new.featured and new.status <> 'published' then
    raise exception 'Only published articles can be featured';
  end if;

  if new.status = 'published' and first_publication then
    if new.published_at is null then
      raise exception 'A first publication requires a publication date';
    end if;
    if nullif(btrim(new.title), '') is null or nullif(btrim(new.slug), '') is null
       or new.author_id is null or new.category_id is null then
      raise exception 'A published article needs a headline, URL, author and section';
    end if;
    if new.cover_image_id is not null and not exists (
      select 1 from public.media
       where id = new.cover_image_id and nullif(btrim(alt_text), '') is not null
    ) then
      raise exception 'Add cover alt text before publishing';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    if (
      new.title, new.subtitle, new.slug, new.content, new.status,
      new.author_id, new.category_id, new.cover_image_id, new.published_at,
      new.publish_at, new.featured, new.editorial_order, new.meta_description,
      new.corrected_note, new.format
    ) is distinct from (
      old.title, old.subtitle, old.slug, old.content, old.status,
      old.author_id, old.category_id, old.cover_image_id, old.published_at,
      old.publish_at, old.featured, old.editorial_order, old.meta_description,
      old.corrected_note, old.format
    ) then
      new.updated_at := clock_timestamp();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_article_editorial_state on public.articles;
create trigger guard_article_editorial_state
  before insert or update on public.articles
  for each row execute function public.guard_article_editorial_state();

create or replace function public.prevent_taxonomy_or_pick_loss()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'authors' and exists (
    select 1 from public.articles where author_id = old.id
  ) then
    raise exception 'Reassign this author’s articles before deleting the author';
  elsif tg_table_name = 'categories' and exists (
    select 1 from public.articles where category_id = old.id
  ) then
    raise exception 'Reassign this section’s articles before deleting the section';
  elsif tg_table_name = 'articles' and exists (
    select 1 from public.home_editor_picks where article_id = old.id
  ) then
    raise exception 'Remove this article from Editor’s Picks before deleting it';
  end if;
  return old;
end;
$$;

drop trigger if exists prevent_author_loss on public.authors;
create trigger prevent_author_loss before delete on public.authors
  for each row execute function public.prevent_taxonomy_or_pick_loss();
drop trigger if exists prevent_category_loss on public.categories;
create trigger prevent_category_loss before delete on public.categories
  for each row execute function public.prevent_taxonomy_or_pick_loss();
drop trigger if exists prevent_editor_pick_loss on public.articles;
create trigger prevent_editor_pick_loss before delete on public.articles
  for each row execute function public.prevent_taxonomy_or_pick_loss();

create or replace function public.prevent_editor_pick_unpublish()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'published' and new.status <> 'published' and exists (
    select 1 from public.home_editor_picks where article_id = old.id
  ) then
    raise exception 'Replace or remove this article from Editor’s Picks before unpublishing it';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_editor_pick_unpublish on public.articles;
create trigger prevent_editor_pick_unpublish
  before update of status on public.articles
  for each row execute function public.prevent_editor_pick_unpublish();

create or replace function public.set_article_editorial_order(
  p_article_id uuid, p_featured boolean, p_editorial_order integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_maitreya_admin() then
    raise exception 'administrator claim required' using errcode = '42501';
  end if;
  if not exists (select 1 from public.articles where id = p_article_id) then
    raise exception 'article not found';
  end if;
  if p_featured and not exists (
    select 1 from public.articles
     where id = p_article_id and status = 'published'
  ) then
    raise exception 'Only a published article can be featured';
  end if;

  if p_featured then
    update public.articles
       set featured = false, editorial_order = 0
     where id <> p_article_id and status = 'published'
       and featured = true
       and editorial_order = least(4, greatest(1, p_editorial_order));
  end if;

  update public.articles
     set featured = p_featured,
         editorial_order = case
           when p_featured then least(4, greatest(1, p_editorial_order))
           else 0 end
   where id = p_article_id;
end;
$$;
revoke all on function public.set_article_editorial_order(uuid,boolean,integer)
  from public, anon;
grant execute on function public.set_article_editorial_order(uuid,boolean,integer)
  to authenticated;

commit;
