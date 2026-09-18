-- 0021: reversible media deletion for the editorial library.
-- Files stay in Storage until a future retention job removes soft-deleted rows.
alter table public.media add column if not exists deleted_at timestamptz;
create index if not exists media_active_created_at_idx on public.media (created_at desc) where deleted_at is null;
comment on column public.media.deleted_at is 'Soft-deletion timestamp. Keeps media recoverable for undo and preserves storage integrity.';
