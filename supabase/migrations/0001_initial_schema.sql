-- Migration 0001 — inferred base schema (Phase 0)
--
-- RECONSTRUCTED from application types and migrations 0002–0005.
-- Diff against your live Supabase project before applying on a fresh DB.
-- If tables already exist, skip CREATE TABLE sections and run only missing pieces.
--
-- After applying: run 0002, 0003, 0004, 0005 (or 0006) in order on new projects.

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------

create table if not exists authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  bio text,
  avatar_url text,
  slug text,
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  storage_path text not null unique,
  alt_text text,
  caption text,
  credit text,
  created_at timestamptz not null default now()
);

create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  slug text not null unique,
  content jsonb,
  status text not null default 'draft',
  published_at timestamptz,
  author_id uuid references authors(id) on delete set null,
  category_id uuid references categories(id) on delete set null,
  cover_image_id uuid references media(id) on delete set null,
  featured boolean not null default false,
  editorial_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists articles_status_published_idx
  on articles (published_at desc nulls last)
  where status = 'published';

create index if not exists articles_slug_idx on articles (slug);

-- ---------------------------------------------------------------------------
-- Editorial ordering RPC (used by admin publish flow)
-- ---------------------------------------------------------------------------

create or replace function set_article_editorial_order(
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
  update articles
     set featured = p_featured,
         editorial_order = case when p_featured then greatest(1, p_editorial_order) else 0 end
   where id = p_article_id;
end;
$$;

grant execute on function set_article_editorial_order(uuid, boolean, integer)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security (target posture — verify against live policies)
--
-- Public site reads published articles via anon key.
-- CMS writes use authenticated + browser client; disable public sign-up
-- and gate /admin with ADMIN_EMAILS in the Next.js app.
-- ---------------------------------------------------------------------------

alter table articles enable row level security;
alter table authors enable row level security;
alter table categories enable row level security;
alter table media enable row level security;

drop policy if exists "Public read published articles" on articles;
create policy "Public read published articles"
  on articles for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Authenticated manage articles" on articles;
create policy "Authenticated manage articles"
  on articles for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Public read authors" on authors;
create policy "Public read authors"
  on authors for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated manage authors" on authors;
create policy "Authenticated manage authors"
  on authors for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Public read categories" on categories;
create policy "Public read categories"
  on categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated manage categories" on categories;
create policy "Authenticated manage categories"
  on categories for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Public read media" on media;
create policy "Public read media"
  on media for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated manage media" on media;
create policy "Authenticated manage media"
  on media for all
  to authenticated
  using (true)
  with check (true);

-- Storage bucket `article-images` (public read) must be created in Dashboard
-- or via storage API; not expressible in standard SQL migrations here.
