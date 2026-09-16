# MAITREYA admin access and verification

The browser, middleware, protected APIs, and database policies now use one
authority: the Supabase user's `app_metadata.maitreya_admin` claim. An email
address alone does not grant publishing access. `ADMIN_EMAILS` is only the
contact-form destination.

## One-time Supabase setup

1. Ensure the founder's account exists in Supabase Authentication → Users and
   email/password sign-in is enabled. Disable public sign-up; do not share this
   account.
2. Apply `supabase/migrations/0012_admin_access_alignment.sql` in the SQL
   editor after the already-applied 0011 migration. If migration 0010 has not
   been applied, its newsletter delivery changes still need separate review
   before relying on publication email retries.
3. In a trusted SQL-editor session, replace the placeholder below with the
   founder account's exact email and run it once. Verify that exactly one row
   was updated. Never place a service-role key or this operation in browser code.

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
       || '{"maitreya_admin": true}'::jsonb
   where lower(email) = lower('<FOUNDER_EMAIL>');
   ```

4. Sign out and sign in again so the new JWT carries the claim. A previously
   issued session can still have the old claim until refreshed.
5. Under Supabase Authentication → URL Configuration, allow the local and
   production callback URLs used by password recovery:
   `http://localhost:3000/auth/callback?next=/admin/reset-password` and
   `https://maitreyamag.vercel.app/auth/callback?next=/admin/reset-password`.
   Set production Site URL to `https://maitreyamag.vercel.app`. These are the
   exact `redirectTo` values sent by the current login form.
6. Confirm outbound Auth emails are enabled and delivered. Supabase's default
   email service can be rate-limited; a successfully requested reset does not
   prove that the message reached the inbox.

## End-to-end acceptance test

Use a test draft and a non-production image; avoid publishing an unintended
real article or sending a newsletter to live subscribers during testing.

1. Sign in at `/admin/login`. The account must reach `/admin`; an unclaimed
   account must remain blocked.
2. Reload `/admin`, then visit a protected edit URL directly to verify session
   persistence and route protection.
3. Create a draft with headline, author, section, body, and optional image.
   Save, reload, and verify the content and cover metadata persisted.
4. Edit the draft, preview the saved version, then publish when intentionally
   ready. Verify article URL, publication date, homepage position, and revision.
5. Edit the published article and use Save changes. Verify it remains live and
   the first-publication email is not sent again.
6. Unpublish, then republish, and verify the publication email remains a
   first-publication-only event. Delete the test article only after checking
   that deleting is intended.
7. Sign out and verify direct navigation to `/admin` returns to login.
8. Request password recovery from the login page, open the email link, set a
   new password, then sign in with it. The old password must fail.

The final authentication and email checks require the founder to perform them
with their own credentials and inbox; they cannot be meaningfully completed
from a repository-only test run.
