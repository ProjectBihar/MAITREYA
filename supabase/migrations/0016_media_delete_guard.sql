-- Keep the media row and public image references intact if any article uses it.
begin;
create or replace function public.prevent_used_media_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.articles
     where cover_image_id = old.id
        or position(old.id::text in content::text) > 0
  ) then
    raise exception 'Remove this image from articles before deleting it';
  end if;
  return old;
end;
$$;
drop trigger if exists prevent_used_media_delete on public.media;
create trigger prevent_used_media_delete
  before delete on public.media
  for each row execute function public.prevent_used_media_delete();
commit;
