-- Phase 3: article format label (replaces hardcoded ESSAY kicker)
alter table articles
  add column if not exists format text not null default 'essay';

-- Normalize any bad values before adding constraint
update articles
  set format = 'essay'
  where format is null
     or format not in ('essay', 'reportage', 'interview', 'analysis', 'review');

alter table articles
  drop constraint if exists articles_format_check;

alter table articles
  add constraint articles_format_check
  check (format in ('essay', 'reportage', 'interview', 'analysis', 'review'));
