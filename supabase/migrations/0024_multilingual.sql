-- Migration 0024 — Multilingual support (en, mai, bho, mag)
--
-- Safe, idempotent, zero data deleted.
-- Apply in Supabase SQL Editor after taking a dashboard backup.
--
-- What this migration does:
--   1. Creates public.article_translations (one row per article per language).
--   2. Backfills every existing row in public.articles as locale = 'en'.
--   3. Adds per-language columns for section names (categories) and author bios.
--   4. Adds RLS so the public reads only published versions whose parent article
--      is published, and only authorized editors (is_maitreya_admin()) can write.
--   5. Adds triggers to maintain search_text (for Devanagari + Latin search),
--      updated_at, og_updated_at, and publication guards on article_translations.
--   6. Extends media delete-guard and public-read RLS to cover images referenced
--      inside article_translations.body.

begin;

-- ---------------------------------------------------------------------------
-- 1. article_translations
-- ---------------------------------------------------------------------------

create table if not exists public.article_translations (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  locale text not null check (locale in ('en', 'mai', 'bho', 'mag')),

  -- Editorial content
  title text not null default '',
  summary text,
  body jsonb,
  pull_quotes jsonb not null default '[]'::jsonb
    check (jsonb_typeof(pull_quotes) = 'array'),
  image_caption text,
  meta_description text,
  corrected_note text,

  -- Translation / rights attribution
  original_title text,
  original_author text,
  source_url text
    check (source_url is null or btrim(source_url) = '' or source_url ~* '^https?://'),
  translator text,
  rights_status text
    check (rights_status is null or rights_status in ('public_domain', 'permission_received')),

  -- Publishing state
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Per-language social card overrides / cache-bust version
  og_title text,
  og_description text,
  og_updated_at timestamptz,

  -- Trigger-maintained plain text for reliable substring search across
  -- Latin and Devanagari without language-specific stemming bugs.
  search_text text not null default '',

  unique (article_id, locale)
);

comment on table public.article_translations is
  'Per-language versions of each article (en, mai, bho, mag). One row per article per locale.';
comment on column public.article_translations.pull_quotes is
  'JSON array of pull quote strings for this language version, separate from inline blockquotes.';
comment on column public.article_translations.rights_status is
  'For translated works: public_domain or permission_received.';
comment on column public.article_translations.search_text is
  'Plain-text index maintained by trigger from title, summary, pull quotes, credits, and body JSON.';

create index if not exists article_translations_locale_status_published_idx
  on public.article_translations (locale, status, published_at desc nulls last);

create index if not exists article_translations_article_id_idx
  on public.article_translations (article_id);

-- ---------------------------------------------------------------------------
-- 2. Section names & author bios in all four languages
--    (Existing columns remain English so nothing existing breaks.)
-- ---------------------------------------------------------------------------

alter table public.categories
  add column if not exists name_mai text,
  add column if not exists name_bho text,
  add column if not exists name_mag text;

comment on column public.categories.name_mai is 'Section name in Maithili.';
comment on column public.categories.name_bho is 'Section name in Bhojpuri.';
comment on column public.categories.name_mag is 'Section name in Magahi.';

alter table public.authors
  add column if not exists bio_mai text,
  add column if not exists bio_bho text,
  add column if not exists bio_mag text,
  add column if not exists short_bio_mai text,
  add column if not exists short_bio_bho text,
  add column if not exists short_bio_mag text;

comment on column public.authors.bio_mai is 'Full author bio in Maithili.';
comment on column public.authors.bio_bho is 'Full author bio in Bhojpuri.';
comment on column public.authors.bio_mag is 'Full author bio in Magahi.';
comment on column public.authors.short_bio_mai is 'Short author blurb in Maithili.';
comment on column public.authors.short_bio_bho is 'Short author blurb in Bhojpuri.';
comment on column public.authors.short_bio_mag is 'Short author blurb in Magahi.';

-- ---------------------------------------------------------------------------
-- 3. Helper: extract searchable plain text from a translation row
-- ---------------------------------------------------------------------------

create or replace function public.build_translation_search_text(
  p_title text,
  p_summary text,
  p_pull_quotes jsonb,
  p_body jsonb,
  p_original_title text,
  p_original_author text,
  p_translator text
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_body_text text := '';
  v_quotes_text text := '';
begin
  if p_body is not null then
    select coalesce(string_agg(elem.value, ' '), '')
      into v_body_text
      from jsonb_array_elements_text(
        jsonb_path_query_array(p_body, '$.**.text')
      ) as elem(value);
  end if;

  if p_pull_quotes is not null and jsonb_typeof(p_pull_quotes) = 'array' then
    select coalesce(string_agg(q.value, ' '), '')
      into v_quotes_text
      from jsonb_array_elements_text(p_pull_quotes) as q(value);
  end if;

  return btrim(
    concat_ws(
      ' ',
      nullif(btrim(coalesce(p_title, '')), ''),
      nullif(btrim(coalesce(p_summary, '')), ''),
      nullif(btrim(v_quotes_text), ''),
      nullif(btrim(coalesce(p_original_title, '')), ''),
      nullif(btrim(coalesce(p_original_author, '')), ''),
      nullif(btrim(coalesce(p_translator, '')), ''),
      nullif(btrim(v_body_text), '')
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Backfill existing articles as English ('en')
--    Runs before the publish-guard trigger so historical rows migrate cleanly.
-- ---------------------------------------------------------------------------

insert into public.article_translations (
  article_id,
  locale,
  title,
  summary,
  body,
  pull_quotes,
  image_caption,
  meta_description,
  corrected_note,
  status,
  published_at,
  created_at,
  updated_at,
  og_title,
  og_description,
  og_updated_at,
  search_text
)
select
  a.id,
  'en',
  a.title,
  a.subtitle,
  a.content,
  '[]'::jsonb,
  m.caption,
  a.meta_description,
  a.corrected_note,
  case when a.status = 'published' then 'published' else 'draft' end,
  a.published_at,
  coalesce(a.created_at, now()),
  coalesce(a.updated_at, a.created_at, now()),
  a.og_title,
  a.og_description,
  a.og_updated_at,
  public.build_translation_search_text(
    a.title,
    a.subtitle,
    '[]'::jsonb,
    a.content,
    null,
    null,
    null
  )
from public.articles a
left join public.media m on m.id = a.cover_image_id
on conflict (article_id, locale) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Triggers on article_translations
-- ---------------------------------------------------------------------------

create or replace function public.guard_article_translation_state()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Normalise blank strings on optional metadata columns
  new.title := coalesce(new.title, '');
  if new.source_url is not null and btrim(new.source_url) = '' then
    new.source_url := null;
  end if;
  if new.pull_quotes is null then
    new.pull_quotes := '[]'::jsonb;
  end if;

  -- Maintain search_text
  new.search_text := public.build_translation_search_text(
    new.title,
    new.summary,
    new.pull_quotes,
    new.body,
    new.original_title,
    new.original_author,
    new.translator
  );

  -- Guard publishing: require headline and non-empty body text
  if new.status = 'published' then
    if nullif(btrim(new.title), '') is null then
      raise exception 'Add a headline before publishing this language version';
    end if;

    if new.body is null or not exists (
      select 1
        from jsonb_array_elements_text(
          jsonb_path_query_array(new.body, '$.**.text')
        ) as body_text(value)
       where btrim(body_text.value) <> ''
    ) then
      raise exception 'Add article text before publishing this language version';
    end if;

    if new.published_at is null then
      new.published_at := clock_timestamp();
    end if;
  end if;

  -- Version stamps
  if tg_op = 'INSERT' then
    new.og_updated_at := coalesce(new.og_updated_at, clock_timestamp());
  else
    if (
      new.title, new.summary, new.body, new.pull_quotes, new.image_caption,
      new.meta_description, new.corrected_note, new.original_title,
      new.original_author, new.source_url, new.translator, new.rights_status,
      new.status, new.published_at, new.og_title, new.og_description
    ) is distinct from (
      old.title, old.summary, old.body, old.pull_quotes, old.image_caption,
      old.meta_description, old.corrected_note, old.original_title,
      old.original_author, old.source_url, old.translator, old.rights_status,
      old.status, old.published_at, old.og_title, old.og_description
    ) then
      new.updated_at := clock_timestamp();
    end if;

    if (
      new.title, new.summary, new.og_title, new.og_description, new.status
    ) is distinct from (
      old.title, old.summary, old.og_title, old.og_description, old.status
    ) then
      new.og_updated_at := clock_timestamp();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_article_translation_state on public.article_translations;
create trigger guard_article_translation_state
  before insert or update on public.article_translations
  for each row execute function public.guard_article_translation_state();

-- ---------------------------------------------------------------------------
-- 6. Row Level Security on article_translations
-- ---------------------------------------------------------------------------

alter table public.article_translations enable row level security;

drop policy if exists "Public read published article translations" on public.article_translations;
create policy "Public read published article translations"
  on public.article_translations for select
  to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1
        from public.articles a
       where a.id = article_translations.article_id
         and a.status = 'published'
    )
  );

drop policy if exists "Maitreya admin manages article translations" on public.article_translations;
create policy "Maitreya admin manages article translations"
  on public.article_translations for all
  to authenticated
  using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

-- ---------------------------------------------------------------------------
-- 7. Extend media lifecycle guards to include article_translations.body
-- ---------------------------------------------------------------------------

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
  ) or exists (
    select 1 from public.article_translations
     where body is not null
       and position(old.id::text in body::text) > 0
  ) then
    raise exception 'Remove this image from articles before deleting it';
  end if;
  return old;
end;
$$;

drop policy if exists "Public can view published media" on public.media;
create policy "Public can view published media"
  on public.media for select to anon, authenticated
  using (
    exists (
      select 1 from public.articles a
       where a.status = 'published'
         and (
           a.cover_image_id = media.id
           or a.og_image_id = media.id
           or position(media.id::text in a.content::text) > 0
           or exists (
             select 1 from public.article_translations t
              where t.article_id = a.id
                and t.status = 'published'
                and t.body is not null
                and position(media.id::text in t.body::text) > 0
           )
         )
    )
  );

commit;
