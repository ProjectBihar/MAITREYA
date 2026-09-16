-- A direct status write must not make an image-only/empty document live.
-- Existing published rows were checked before applying this migration.
begin;
create or replace function public.require_published_article_text()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and not exists (
    select 1
      from jsonb_array_elements_text(
        jsonb_path_query_array(new.content, '$.**.text')
      ) as body_text(value)
     where btrim(body_text.value) <> ''
  ) then
    raise exception 'Add article text before publishing';
  end if;
  return new;
end;
$$;
drop trigger if exists require_published_article_text on public.articles;
create trigger require_published_article_text
  before insert or update of content, status on public.articles
  for each row execute function public.require_published_article_text();
commit;
