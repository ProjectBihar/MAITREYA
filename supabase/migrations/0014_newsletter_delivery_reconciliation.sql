-- Reconcile the LIVE legacy newsletter schema without replaying all of 0010.
-- Existing newsletter_article_sends rows are historical first publications;
-- preserve them as completed so republishing cannot send a duplicate letter.
begin;

alter table public.newsletter_article_sends
  alter column sent_at drop not null,
  alter column sent_at drop default,
  add column if not exists status text not null default 'pending',
  add column if not exists attempt_count integer not null default 0,
  add column if not exists started_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists sent_count integer not null default 0,
  add column if not exists failed_count integer not null default 0,
  add column if not exists last_error text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.newsletter_article_sends'::regclass
      and conname = 'newsletter_article_sends_status_check'
  ) then
    alter table public.newsletter_article_sends
      add constraint newsletter_article_sends_status_check
      check (status in ('pending', 'processing', 'completed', 'failed'));
  end if;
end $$;

update public.newsletter_article_sends
   set status = 'completed',
       completed_at = coalesce(completed_at, sent_at),
       sent_count = coalesce(sent_count, 0)
 where sent_at is not null and status = 'pending';

-- Existing published stories without a legacy send receipt predate this
-- migration. Do not surprise subscribers with a retrospective bulk mailing.
-- These rows record "no retrospective send", not successful delivery.
insert into public.newsletter_article_sends (
  article_id, status, completed_at, sent_count
)
select id, 'completed', now(), 0
  from public.articles
 where status = 'published'
on conflict (article_id) do nothing;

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

-- These operational tables are accessed only by the server's service role.
revoke all on public.newsletter_deliveries from anon, authenticated;
revoke all on public.newsletter_article_sends from anon, authenticated;

create or replace function public.claim_newsletter_article_send(p_article_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status text;
  current_started_at timestamptz;
begin
  -- The first concurrent claimant inserts; all others lock that row below.
  insert into public.newsletter_article_sends (
    article_id, status, attempt_count, started_at
  ) values (p_article_id, 'pending', 0, null)
  on conflict (article_id) do nothing;

  select status, started_at
    into current_status, current_started_at
    from public.newsletter_article_sends
   where article_id = p_article_id
   for update;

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

revoke all on function public.claim_newsletter_article_send(uuid)
  from public, anon, authenticated;
grant execute on function public.claim_newsletter_article_send(uuid)
  to service_role;

-- The live function ACLs drifted from 0010/0012. Their own claim checks
-- already reject anonymous calls, but the grants should match that intent.
revoke execute on function public.is_maitreya_admin() from anon;
revoke execute on function public.set_article_editorial_order(uuid, boolean, integer) from anon;
revoke execute on function public.set_home_editor_picks(uuid[]) from anon;

commit;
