# Deployment checklist — 2026-09-16 integrity release

Apply these steps in order. The migration intentionally fails closed: deploying
the code before assigning the founder claim will make CMS writes fail.

1. In Supabase SQL Editor, run
   `supabase/migrations/0010_admin_and_newsletter_integrity.sql`.
2. In the same trusted SQL session, replace the placeholder and run:

   ```sql
   update auth.users
      set raw_app_meta_data =
          coalesce(raw_app_meta_data, '{}'::jsonb)
          || '{"maitreya_admin": true}'::jsonb
    where email = '<YOUR ONE ADMIN EMAIL>';
   ```

3. Remove the claim from every other account:

   ```sql
   update auth.users
      set raw_app_meta_data =
          coalesce(raw_app_meta_data, '{}'::jsonb) - 'maitreya_admin'
    where email <> '<YOUR ONE ADMIN EMAIL>';
   ```

4. In Vercel Production environment variables set:

   - `NEXT_PUBLIC_SITE_URL=https://maitreyamag.vercel.app`
   - `ADMIN_EMAILS=<CONTACT RECIPIENT EMAIL>` only if contact messages should be delivered there; this variable does not grant admin access
   - `VIEW_HASH_SECRET=<a long random server-only value>`
   - existing Supabase and email-provider variables unchanged

5. Sign out of MAITREYA admin and sign back in so Supabase issues a JWT carrying
   the new app-metadata claim.
6. Deploy. The build intentionally rejects the obsolete
   `pb-maitreya.vercel.app` canonical value.
7. Verify one draft save, first publication, public rendering, one newsletter
   delivery, a second edit with no second publication email, sitemap/robots/RSS
   hosts, and a scheduled publication.
8. Keep the old Vercel deployment/domain attached long enough for the permanent
   host-aware redirect in `next.config.mjs` to serve existing links.

Before step 1, inspect the live migration history and existing Storage policies.
This repository records intended SQL, not a trustworthy snapshot of production.
Review any policy with an unfamiliar name before applying 0010; another
permissive policy would still grant access because PostgreSQL combines
permissive RLS policies with OR. Confirm that Auth public signup is disabled.
If 0011 was applied without 0010, apply `0012_admin_access_alignment.sql`
for the admin policy alignment and review the separate 0010 newsletter changes.
Follow `ADMIN_ACCESS_AND_TESTING.md` for Auth redirect allowlists and recovery.

Newsletter delivery is initiated synchronously when an article first becomes
published, with failed recipient records retried on a later dashboard visit.
Do not treat a publication toast as proof of delivery: verify the provider and
`newsletter_article_sends`/`newsletter_deliveries` status. Email-provider
timeouts after acceptance are inherently ambiguous without provider-side
idempotency; test this path in staging before sending to real subscribers.
Scheduled publication remains dashboard-triggered, not clock-exact.
