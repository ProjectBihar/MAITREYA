-- Apply after 0011. The same app_metadata claim now protects the app and
-- the database. This migration is safe to rerun if 0010 was applied already.
-- It does not grant the claim to any account or modify publication data.

create or replace function public.is_maitreya_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'maitreya_admin')::boolean, false);
$$;
revoke all on function public.is_maitreya_admin() from public;
grant execute on function public.is_maitreya_admin() to authenticated;

drop policy if exists "Authenticated manage articles" on public.articles;
drop policy if exists "Authenticated users can manage articles" on public.articles;
drop policy if exists "Maitreya admin manages articles" on public.articles;
create policy "Maitreya admin manages articles" on public.articles
  for all to authenticated using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "Authenticated manage authors" on public.authors;
drop policy if exists "Authenticated users can manage authors" on public.authors;
drop policy if exists "Maitreya admin manages authors" on public.authors;
create policy "Maitreya admin manages authors" on public.authors
  for all to authenticated using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "Authenticated manage categories" on public.categories;
drop policy if exists "Authenticated users can manage categories" on public.categories;
drop policy if exists "Maitreya admin manages categories" on public.categories;
create policy "Maitreya admin manages categories" on public.categories
  for all to authenticated using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "Authenticated manage media" on public.media;
drop policy if exists "Authenticated users can manage media" on public.media;
drop policy if exists "Maitreya admin manages media" on public.media;
create policy "Maitreya admin manages media" on public.media
  for all to authenticated using (public.is_maitreya_admin())
  with check (public.is_maitreya_admin());

drop policy if exists "authenticated read revisions" on public.article_revisions;
drop policy if exists "authenticated insert revisions" on public.article_revisions;
drop policy if exists "authenticated manage revisions" on public.article_revisions;
drop policy if exists "Admins can read revisions" on public.article_revisions;
drop policy if exists "Authenticated users can insert revisions" on public.article_revisions;
drop policy if exists "Maitreya admin reads revisions" on public.article_revisions;
drop policy if exists "Maitreya admin inserts revisions" on public.article_revisions;
create policy "Maitreya admin reads revisions" on public.article_revisions
  for select to authenticated using (public.is_maitreya_admin());
create policy "Maitreya admin inserts revisions" on public.article_revisions
  for insert to authenticated with check (public.is_maitreya_admin());

drop policy if exists "Authenticated upload article images" on storage.objects;
drop policy if exists "Authenticated update article images" on storage.objects;
drop policy if exists "Authenticated delete article images" on storage.objects;
drop policy if exists "Authenticated users can upload article images" on storage.objects;
drop policy if exists "Authenticated users can update article images" on storage.objects;
drop policy if exists "Authenticated users can delete article images" on storage.objects;
drop policy if exists "Maitreya admin uploads article images" on storage.objects;
drop policy if exists "Maitreya admin updates article images" on storage.objects;
drop policy if exists "Maitreya admin deletes article images" on storage.objects;
create policy "Maitreya admin uploads article images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'article-images' and public.is_maitreya_admin());
create policy "Maitreya admin updates article images" on storage.objects
  for update to authenticated
  using (bucket_id = 'article-images' and public.is_maitreya_admin())
  with check (bucket_id = 'article-images' and public.is_maitreya_admin());
create policy "Maitreya admin deletes article images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'article-images' and public.is_maitreya_admin());

create or replace function public.set_article_editorial_order(
  p_article_id uuid, p_featured boolean, p_editorial_order integer
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_maitreya_admin() then
    raise exception 'administrator claim required' using errcode = '42501';
  end if;
  if p_featured then
    update public.articles set featured = false, editorial_order = 0
    where id <> p_article_id and status = 'published'
      and featured = true
      and editorial_order = least(4, greatest(1, p_editorial_order));
  end if;
  update public.articles
  set featured = p_featured,
      editorial_order = case when p_featured then least(4, greatest(1, p_editorial_order)) else 0 end
  where id = p_article_id;
end;
$$;
revoke all on function public.set_article_editorial_order(uuid, boolean, integer) from public;
grant execute on function public.set_article_editorial_order(uuid, boolean, integer) to authenticated;
