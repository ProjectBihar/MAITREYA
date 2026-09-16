# Publication email and editorial integrity

The database changes described below are live. Application behavior depends on
the deployed commit and its environment configuration.

## Live reconciliation (2026-09-16)

The live Supabase project was inspected before applying `0014`–`0016`.
Migration `0014` added the missing delivery receipts and claim function without
replaying the unrelated parts of `0010`. Seven pre-existing send rows were
preserved. Eight other already-published articles were recorded as historical
completions, **not** sent retrospectively. The resulting live count was 15
completed article send records and zero delivery records. No email was sent by
the migration.

At verification time, the subscriber table held seven **pending** addresses
and zero confirmed addresses. No publication email can be delivered to this
audience until subscribers confirm their opt-in. Do not promote pending rows
to confirmed administratively without the subscribers' consent.

`0015` adds publication/curation guards, `updated_at` version tracking, and
database-level protection against losing author, section or Editor’s Picks
references. `0016` prevents deletion of media referenced by article covers or
body JSON. `0017` lets public readers resolve metadata for images used inside
published articles while leaving draft-only media metadata private. These
migrations were applied to the live project and their objects
were verified in Supabase SQL Editor. No production article was edited.
`0018` also rejects an empty-body article at the database publication boundary;
all 15 existing published documents passed the preflight text check.
`0019` limits new `article-images` uploads to 5 MB and JPG/PNG/WebP/GIF at the
Storage bucket as well as in the editor. The live bucket values were verified.

Four older published articles still have null `published_at`: `culture`,
`institutions`, `small-cities`, and `aspiration-map`. Their identical
`created_at` values do not establish true publication dates. Do not backfill
them automatically. Once the dates are established editorially, set the
correct timestamps and only then add a global `published_at` constraint.

## First-publication delivery

Publishing a new article calls the admin-only notification route. The service
role claims one article send record; completed articles are never claimed
again. Per-subscriber delivery receipts make failed sends retryable without
intentionally mailing successful recipients twice. Resend additionally receives
a stable idempotency key per article and subscriber, which protects short-term
retries when provider acceptance and database receipt recording disagree. The
provider's idempotency window is 24 hours, so no system can promise exactly-once
delivery after an indefinitely delayed receipt failure.

Only confirmed subscribers with an unsubscribe token are recipients. A single
send currently supports up to 1,000 such subscribers; larger lists fail before
sending any email, rather than silently omitting people. This must be replaced
with a durable batch worker before the list grows that large.

The Articles desk retries one failed article send when opened. A published
article's “More → Check / retry letter” action is also available. The desk also
reconciles one newly published article that lacks a send record, covering a
closed browser tab between publication and the notification request. A completed
historical article returns “already complete” and is not remailed.

Required deployment environment names: `SUPABASE_SERVICE_ROLE_KEY`,
`NEWSLETTER_FROM`, and either `RESEND_API_KEY` or `BREVO_API_KEY`. Do not place
these values in this repository. The sender domain must be approved by the
selected provider. A successful SMTP configuration for Supabase Auth is
separate from the publication-email API configuration.
The Vercel Production environment lists the required variable names; their
secret values and actual provider delivery were not inspected or tested here.

## Scheduling limitation

Scheduled articles still publish when an administrator opens the Articles
desk after their due time. The UI now says this explicitly. Vercel Hobby cron
cannot provide minute-accurate scheduling, so do not describe this as an
exact-time scheduler. If exact timing becomes essential, design a separately
authenticated scheduled worker and test its duplicate-delivery behavior.

## Safe verification

1. Confirm `newsletter_deliveries` exists with RLS enabled and no public
   policies, and `claim_newsletter_article_send(uuid)` is executable only by
   `service_role`.
2. Confirm historical `newsletter_article_sends` rows remain `completed`.
3. In a controlled test, subscribe and confirm a dedicated test address, then
   first-publish a new test article. Verify one delivery receipt and the email.
4. Edit that published article, unpublish/republish it, and use the manual
   retry control. Verify that the test address receives no second publication
   email. Remove the test article and subscription only after checking their
   relationships and retention requirements.

Do not run a live newsletter test against the whole subscriber list merely to
verify a code deployment.
