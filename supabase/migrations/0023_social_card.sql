-- 0023: Phase 1 social-card control.
--
-- Gives an editor editorial control over one article's share card from the
-- existing article form: an optional headline, an optional standfirst, an
-- optional image of its own, a focal point for that image, and a single
-- left/centre/right alignment for the whole text block. Every column is
-- nullable or has a safe default, so no existing row is touched and no
-- backfill is needed for today's cards to keep rendering exactly as they do.
--
-- Also does the two things an override column alone would get wrong:
--   * lets the public (anon) read the media row behind a social image, so
--     /api/og/[slug] can actually resolve it for a published article;
--   * refuses to hard-delete media an article still points at as its social
--     image, matching the guard that already protects covers.
--
-- Applies after 0022.

begin;

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

-- Null means "inherit": og_title ?? title, og_description ?? subtitle,
-- og_image_id ?? cover_image_id. Blank strings are normalised to NULL by the
-- form so the article's own words are never silently duplicated into here.
alter table public.articles
  add column if not exists og_title text,
  add column if not exists og_description text,
  add column if not exists og_image_id uuid,
  add column if not exists og_image_x smallint not null default 50,
  add column if not exists og_image_y smallint not null default 50,
  add column if not exists og_text_align text not null default 'left',
  add column if not exists og_updated_at timestamptz;

comment on column public.articles.og_title is
  'Social-card headline. NULL inherits the article title.';
comment on column public.articles.og_description is
  'Social-card standfirst. NULL inherits the article subtitle.';
comment on column public.articles.og_image_id is
  'Social-card image. NULL inherits the cover. Separate from the cover: a share image is not an editorial credit.';
comment on column public.articles.og_image_x is
  'Horizontal focal point of the social image as a percentage (0 left, 50 centre, 100 right). Survives the object-fit: cover crop.';
comment on column public.articles.og_image_y is
  'Vertical focal point of the social image as a percentage (0 top, 50 centre, 100 bottom).';
comment on column public.articles.og_text_align is
  'Alignment of the card''s whole text block: left, centre or right.';
comment on column public.articles.og_updated_at is
  'Bumped by trigger whenever anything that changes the rendered card changes. Stamps the ?v= on the og:image URL so scrapers refetch; NULL means the card has never been touched, and such articles keep their original URL.';

-- ---------------------------------------------------------------------------
-- Constraints
-- ---------------------------------------------------------------------------

alter table public.articles
  drop constraint if exists articles_og_image_id_fkey;
alter table public.articles
  add constraint articles_og_image_id_fkey
  foreign key (og_image_id) references public.media (id) on delete set null;

alter table public.articles
  drop constraint if exists articles_og_image_x_range;
alter table public.articles
  add constraint articles_og_image_x_range
  check (og_image_x >= 0 and og_image_x <= 100);

alter table public.articles
  drop constraint if exists articles_og_image_y_range;
alter table public.articles
  add constraint articles_og_image_y_range
  check (og_image_y >= 0 and og_image_y <= 100);

alter table public.articles
  drop constraint if exists articles_og_text_align_allowed;
alter table public.articles
  add constraint articles_og_text_align_allowed
  check (og_text_align in ('left', 'center', 'right'));

-- ---------------------------------------------------------------------------
-- Version stamp
--
-- One trigger owns og_updated_at so the URL cannot depend on which client
-- remembered to write it. It runs last among the row triggers on articles
-- (firing order is alphabetical: guard_article_editorial_state, ...,
-- set_article_og_version), which matters below.
-- ---------------------------------------------------------------------------

create or replace function public.set_article_og_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- A new article gets its version once, here, and never again unless the
    -- card actually changes. Rows that predate this migration keep NULL and
    -- therefore the exact URL they have today.
    new.og_updated_at := clock_timestamp();
    return new;
  end if;

  /*
   * Everything the *automatic* card draws on: headline, standfirst, cover,
   * format and section all appear in the rendered image, so changing any of
   * them has to invalidate it too — otherwise an editor who renames a piece
   * would leave every platform showing the old headline indefinitely.
   */
  if (new.title, new.subtitle, new.cover_image_id, new.format, new.category_id)
       is distinct from
     (old.title, old.subtitle, old.cover_image_id, old.format, old.category_id) then
    new.og_updated_at := clock_timestamp();
  end if;

  /*
   * The explicit overrides, including the focal point and the alignment —
   * both of which change the image without changing a single word.
   */
  if (new.og_title, new.og_description, new.og_image_id,
      new.og_image_x, new.og_image_y, new.og_text_align)
       is distinct from
     (old.og_title, old.og_description, old.og_image_id,
      old.og_image_x, old.og_image_y, old.og_text_align) then
    new.og_updated_at := clock_timestamp();

    /*
     * guard_article_editorial_state only bumps updated_at for the columns it
     * already knew about. A save that changes nothing but the social card
     * would therefore leave updated_at alone and sail past the editor form's
     * optimistic-concurrency check. Bumping it here keeps that guard honest.
     */
    new.updated_at := clock_timestamp();
  end if;

  return new;
end;
$$;

drop trigger if exists set_article_og_version on public.articles;
create trigger set_article_og_version
  before insert or update on public.articles
  for each row execute function public.set_article_og_version();

-- ---------------------------------------------------------------------------
-- Media lifecycle
--
-- An article's social image is exactly as much in use as its cover, so it
-- joins the same two protections rather than getting a new scheme of its own.
-- ---------------------------------------------------------------------------

-- 1. Hard delete: refuse while any article still points at the asset.
create or replace function public.prevent_used_media_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.articles
     where cover_image_id = old.id
        or og_image_id = old.id
        or position(old.id::text in content::text) > 0
  ) then
    raise exception 'Remove this image from articles before deleting it';
  end if;
  return old;
end;
$$;

-- 2. Public read (migration 0017): /api/og/[slug] runs as anon, so a social
--    image that is neither the cover nor inline would otherwise be invisible
--    to it and the card would silently lose its picture.
drop policy if exists "Public can view published media" on public.media;
create policy "Public can view published media"
  on public.media for select to anon, authenticated
  using (
    exists (
      select 1 from public.articles
       where status = 'published'
         and (
           cover_image_id = media.id
           or og_image_id = media.id
           or position(media.id::text in content::text) > 0
         )
    )
  );

commit;
