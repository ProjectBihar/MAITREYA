-- MAITREYA integrity hardening.
-- Apply after 0009, BEFORE deploying code that relies on delivery state.
-- HISTORICAL NOTE (2026-09-16): Do not run this entire file against the live
-- project now. Its remaining newsletter pieces were reconciled in 0014, and
-- its unconditional published_at backfill would assign invented dates to four
-- older articles. 0014 also replaces its claim function with a concurrency-
-- safe version. Keep this file for historical/fresh-schema reference only.
--
-- One-time founder action after applying:
--   update auth.users
--      set raw_app_meta_data =
--          coalesce(raw_app_meta_data, '{}'::jsonb)
--          || '{"maitreya_admin": true}'::jsonb
--    where email = '<YOUR ADMIN EMAIL>';
-- Then sign out and back in so the JWT contains the claim.

-- ---------------------------------------------------------------------------
-- One administrator authority at the database boundary
-- ---------------------------------------------------------------------------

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

drop policy if exists "Authenticated manage articles" on public.articles;
drop policy if exists "Maitreya admin manages articles" on public.articles;
create policy "Maitreya admin manages articles"
  on public.articles for all to authenticated
  using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "Authenticated manage authors" on public.authors;
drop policy if exists "Maitreya admin manages authors" on public.authors;
create policy "Maitreya admin manages authors"
  on public.authors for all to authenticated
  using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "Authenticated manage categories" on public.categories;
drop policy if exists "Maitreya admin manages categories" on public.categories;
create policy "Maitreya admin manages categories"
  on public.categories for all to authenticated
  using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "Authenticated manage media" on public.media;
drop policy if exists "Maitreya admin manages media" on public.media;
create policy "Maitreya admin manages media"
  on public.media for all to authenticated
  using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "authenticated read revisions" on public.article_revisions;
drop policy if exists "authenticated insert revisions" on public.article_revisions;
drop policy if exists "authenticated manage revisions" on public.article_revisions;
drop policy if exists "Admins can read revisions" on public.article_revisions;
drop policy if exists "Authenticated users can insert revisions" on public.article_revisions;
drop policy if exists "Maitreya admin reads revisions" on public.article_revisions;
drop policy if exists "Maitreya admin inserts revisions" on public.article_revisions;
create policy "Maitreya admin reads revisions"
  on public.article_revisions for select to authenticated
  using (public.is_maitreya_admin());
create policy "Maitreya admin inserts revisions"
  on public.article_revisions for insert to authenticated
  with check (public.is_maitreya_admin());

create or replace function public.set_article_editorial_order(
  p_article_id uuid,
  p_featured boolean,
  p_editorial_order integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_maitreya_admin() then
    raise exception 'administrator claim required'
      using errcode = '42501';
  end if;

  -- Replacing the lead/supporting slot is one atomic editorial action.
  -- Clear a previous occupant before assigning the requested position.
  if p_featured then
    update public.articles
       set featured = false,
           editorial_order = 0
     where id <> p_article_id
       and status = 'published'
       and featured = true
       and editorial_order = least(4, greatest(1, p_editorial_order));
  end if;

  update public.articles
     set featured = p_featured,
         editorial_order =
           case
             when p_featured then least(4, greatest(1, p_editorial_order))
             else 0
           end
   where id = p_article_id;
end;
$$;

revoke all on function public.set_article_editorial_order(
  uuid, boolean, integer
) from public;
grant execute on function public.set_article_editorial_order(
  uuid, boolean, integer
) to authenticated;

-- Preserve the existing relative curation while repairing duplicate/zero slots.
with ranked_curated as (
  select
    id,
    row_number() over (
      order by
        case when editorial_order > 0 then 0 else 1 end,
        editorial_order asc,
        published_at desc nulls last,
        id
    )::integer as position
  from public.articles
  where status = 'published' and featured = true
)
update public.articles as article
   set featured = ranked_curated.position <= 4,
       editorial_order = case
         when ranked_curated.position <= 4 then ranked_curated.position
         else 0
       end
  from ranked_curated
 where article.id = ranked_curated.id
   and (
     article.featured is distinct from (ranked_curated.position <= 4)
     or article.editorial_order is distinct from case
       when ranked_curated.position <= 4 then ranked_curated.position
       else 0
     end
   );

-- A single, deterministic editorial position for each curated published story.
create unique index if not exists articles_unique_curated_position_idx
  on public.articles (editorial_order)
  where status = 'published' and featured = true and editorial_order > 0;

update public.articles
   set published_at = coalesce(created_at, now())
 where status = 'published' and published_at is null;

alter table public.articles
  drop constraint if exists articles_published_at_required;
alter table public.articles
  add constraint articles_published_at_required
  check (status <> 'published' or published_at is not null);

-- Repair legacy author slugs that contain spaces or punctuation. Duplicate
-- normalized names receive a deterministic short id suffix.
with normalized as (
  select
    id,
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' as slug_is_valid,
    case
      when slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' then slug
      else coalesce(
        nullif(
          trim(both '-' from regexp_replace(
            regexp_replace(lower(trim(name)), '[^a-z0-9 -]', '', 'g'),
            '[[:space:]-]+',
            '-',
            'g'
          )),
          ''
        ),
        'author-' || left(id::text, 8)
      )
    end as base_slug
  from public.authors
),
ranked as (
  select
    id,
    base_slug,
    row_number() over (
      partition by base_slug
      order by slug_is_valid desc, id
    ) as duplicate_number
  from normalized
)
update public.authors as author
   set slug = case
     when ranked.duplicate_number = 1 then ranked.base_slug
     else ranked.base_slug || '-' || left(author.id::text, 8)
   end
  from ranked
 where author.id = ranked.id
   and author.slug is distinct from case
     when ranked.duplicate_number = 1 then ranked.base_slug
     else ranked.base_slug || '-' || left(author.id::text, 8)
   end;

-- Storage is public to read, admin-only to mutate.
drop policy if exists "Public read article images" on storage.objects;
create policy "Public read article images"
  on storage.objects for select to public
  using (bucket_id = 'article-images');

drop policy if exists "Authenticated upload article images" on storage.objects;
drop policy if exists "Authenticated update article images" on storage.objects;
drop policy if exists "Authenticated delete article images" on storage.objects;
drop policy if exists "Maitreya admin uploads article images" on storage.objects;
drop policy if exists "Maitreya admin updates article images" on storage.objects;
drop policy if exists "Maitreya admin deletes article images" on storage.objects;
create policy "Maitreya admin uploads article images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'article-images' and public.is_maitreya_admin()
  );
create policy "Maitreya admin updates article images"
  on storage.objects for update to authenticated
  using (bucket_id = 'article-images' and public.is_maitreya_admin())
  with check (bucket_id = 'article-images' and public.is_maitreya_admin());
create policy "Maitreya admin deletes article images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'article-images' and public.is_maitreya_admin());

-- ---------------------------------------------------------------------------
-- Durable first-publication email delivery
-- ---------------------------------------------------------------------------

alter table public.newsletter_article_sends
  alter column sent_at drop not null,
  alter column sent_at drop default,
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed')),
  add column if not exists attempt_count integer not null default 0,
  add column if not exists started_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists sent_count integer not null default 0,
  add column if not exists failed_count integer not null default 0,
  add column if not exists last_error text;

-- Rows created by the old implementation represent completed first sends.
update public.newsletter_article_sends
   set status = 'completed',
       completed_at = coalesce(completed_at, sent_at),
       sent_at = coalesce(sent_at, now())
 where status = 'pending' and sent_at is not null;

create table if not exists public.newsletter_deliveries (
  article_id uuid not null references public.articles(id) on delete cascade,
  subscriber_id uuid not null references public.newsletter_subscribers(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'sent', 'failed')),
  attempt_count integer not null default 0,
  last_attempt_at timestamptz,
  sent_at timestamptz,
  last_error text,
  primary key (article_id, subscriber_id)
);

alter table public.newsletter_deliveries enable row level security;

create index if not exists newsletter_deliveries_article_status_idx
  on public.newsletter_deliveries (article_id, status);

create or replace function public.claim_newsletter_article_send(
  p_article_id uuid
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  current_status text;
  current_started_at timestamptz;
begin
  select status, started_at
    into current_status, current_started_at
    from public.newsletter_article_sends
   where article_id = p_article_id
   for update;

  if not found then
    insert into public.newsletter_article_sends (
      article_id, status, attempt_count, started_at
    ) values (
      p_article_id, 'processing', 1, now()
    );
    return 'claimed';
  end if;

  if current_status = 'completed' then
    return 'completed';
  end if;

  if current_status = 'processing'
     and current_started_at > now() - interval '15 minutes' then
    return 'busy';
  end if;

  update public.newsletter_article_sends
     set status = 'processing',
         attempt_count = attempt_count + 1,
         started_at = now(),
         completed_at = null,
         last_error = null
   where article_id = p_article_id;

  return 'claimed';
end;
$$;

revoke all on function public.claim_newsletter_article_send(uuid) from public;
grant execute on function public.claim_newsletter_article_send(uuid)
  to service_role;
