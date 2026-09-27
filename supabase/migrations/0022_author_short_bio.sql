-- 0022: short author bio for the article rail.
-- Full `bio` stays on /authors/[slug]; `short_bio` (1-3 sentences, ~150 chars)
-- is shown beside the article opening, Noema-style.
alter table public.authors add column if not exists short_bio text;
comment on column public.authors.short_bio is 'Short author blurb shown beside the article opening. Full bio stays on the author page.';
