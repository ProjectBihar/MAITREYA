-- Public article rendering needs media metadata for images inside the body,
-- not just the cover. Do not expose draft-only library records.
begin;
drop policy if exists "Public can view published media" on public.media;
create policy "Public can view published media"
  on public.media for select to anon, authenticated
  using (
    exists (
      select 1 from public.articles
       where status = 'published'
         and (
           cover_image_id = media.id
           or position(media.id::text in content::text) > 0
         )
    )
  );
commit;
