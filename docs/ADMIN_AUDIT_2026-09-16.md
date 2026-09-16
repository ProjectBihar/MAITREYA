# MAITREYA admin audit — 2026-09-16

## Architecture and root cause

The `/admin` route group is a Next.js App Router editor. `middleware.ts`
refreshes Supabase SSR cookies and protects shell routes. The shell layout
contains navigation, sign-out, toasts, and a command palette. Admin pages load
articles, authors, sections, and media on the server; client components perform
editorial writes through the Supabase browser client under RLS. API routes use
`lib/admin-api.ts` to recheck authorization. The public site uses separate
published-content reads and revalidation after editor writes.

Login originally required an `ADMIN_EMAILS` environment allowlist while the
database migration and Editor's Picks RPC required the `maitreya_admin` JWT
app-metadata claim. This mismatch made the local sign-in page explicitly
report “Admin is locked” whenever that environment variable was absent.
Successful Supabase authentication could therefore still fail at the app
gate, and an email-only gate did not match the direct database write policy.
The code now uses the claim consistently. The founder must set the claim and
apply migration 0012 in Supabase; the repo alone cannot establish those
external facts.

Recovery sent a link to `/auth/callback`, but the old callback accepted only a
PKCE `code` and redirected to a reset page that did not verify recovery state.
The callback now exchanges code or recovery token-hash links, then grants a
short-lived recovery marker. The reset page requires both that marker and an
authenticated recovery session. Redirect URL allowlisting and Auth-email
delivery must still be configured in Supabase.

## Route and feature inventory

| Area | Relevant implementation | Audit result |
|---|---|---|
| Sign-in, sign-out, recovery | `app/admin/login`, `app/admin/reset-password`, `app/auth/callback`, `SignOutButton.tsx` | Claim gate aligned; recovery/session errors surfaced. Real delivery needs founder test. |
| Route/API protection | `middleware.ts`, `lib/admin-api.ts`, `supabase/migrations/0012_admin_access_alignment.sql` | Fail-closed claim check across page, API, RLS, Storage, and editorial-order RPC. Verify no unknown permissive live policy remains. |
| Article listing | `app/admin/(shell)/page.tsx`, `DashboardTable.tsx`, `ArticleRowActions.tsx` | Filter, create, duplicate, publish/unpublish, delete; list state changes now require confirmation. |
| Create/edit | `ArticleForm.tsx`, `useArticleForm.ts`, `TiptapEditor.tsx` | Server-seeded form with status-preserving saves and edit autosave. In-flight saves are serialized; scheduled saves retain schedule; live updates avoid first-publication semantics. |
| Preview/revisions | `app/admin/preview/[id]`, `RevisionsPanel.tsx`, `/api/revisions*` | Preview is last saved version, now labelled/warned. Revision fetch errors no longer look like empty history; restore warns about unsaved edits. |
| Cover/inline images/media | `lib/supabase/upload.ts`, `MediaLibrary.tsx`, Tiptap image controls | Type/size checks, alt text, metadata, cover linking. Deletion now requires a complete usage scan; Storage and DB deletion are still separate non-atomic operations. |
| Authors/sections | `TaxonomyManager.tsx`, server routes | Shared CRUD with usage-aware deletion; name and bio editing. Stable slugs are not automatically renamed with display names. |
| Homepage curation | `app/admin/(shell)/homepage`, `HomepagePicksManager.tsx`, 0011 RPC | 3–8 curated published picks, independently ordered from lead/supporting placements. Existing lead exclusion is enforced by RPC/trigger. |
| Publishing/email | `ArticleRowActions.tsx`, `useArticleForm.ts`, `/api/newsletter/notify-published`, `/api/publish-due` | Publication email is triggered only for first publication; scheduled promotion depends on the existing server path. Verify migration 0010/email provider state before live use. |

## Functional findings and disposition

- **Critical — authorization mismatch and unset allowlist:** fixed in app code;
  0012 and founder claim remain a required external step.
- **Critical — unusable/unguarded recovery route:** fixed in callback and
  reset page; provider redirect and email settings remain a required external
  step.
- **Important — published edits displayed as a fresh “Publish” action and
  generated repeated publish snapshots:** changed to “Update live article”
  and manual revision snapshots for explicit live updates. Save does not
  demote a live article; newsletter remains first-publication-only.
- **Important — concurrent autosave and manual publish could race:** one
  in-flight save at a time; edits made during a save remain dirty and are
  eligible for another autosave.
- **Important — editing a scheduled draft could silently cancel its future
  publication:** future `publish_at` now survives status-preserving saves.
- **Important — preview was mistaken for current unsaved state:** label and
  warning now make its saved-version semantics explicit.
- **Important — media usage scan ignored query failure/response limits:**
  deletion now aborts on scan failure and paginates article content.
- **Important — revision load failure appeared as “no restore points”:**
  explicit retryable error; network restore failures get a toast.
- **Important — live slug edits left the editor on the old route:** the editor
  now navigates to the new route and invalidates both article paths; changing
  a live URL still intentionally warns that external links can break.
- **Important — irreversible list actions were one click:** status changes
  now use inline confirmation; article deletion already had confirmation.
- **Refinement — an unstyled sign-in submit and generic shell:** corrected
  while preserving the public font/ink system and existing navigation model.

## Design, responsiveness, and accessibility

The old shell mixed an icon-heavy dashboard rail, rounded SaaS-style cards,
and editorial page typography. The revised admin uses the publication's serif
for brand/headlines, subdued sans-serif controls, quiet separators, and
restrained active navigation. It keeps article titles as the visual focus.
At tablet widths navigation becomes a horizontally scrollable editorial bar;
small-screen article rows form a compact two-column summary with actions on
their own line. Forms, media panels, the sticky action bar, and revision rows
reflow. Visible focus outlines and reduced-motion handling remain in place.

## Remaining limitations requiring a real account or deployment context

- No credentials, Supabase dashboard access, live policy dump, Auth email
  delivery log, or provider inbox were available to this repository test.
  Consequently, successful sign-in, actual reset delivery, and the requested
  publish/newsletter sequence cannot honestly be marked end-to-end verified.
- Existing Storage deletion and database row deletion cannot form one atomic
  transaction. A failed second step is reported explicitly; a periodic orphan
  cleanup would be optional at this publication's scale.
- The build requires `NEXT_PUBLIC_SITE_URL=https://maitreyamag.vercel.app`
  and other project configuration. Without a local env file, compilation
  succeeded but production page-data collection halted at that explicit
  configuration guard.
- Scheduled publishing is triggered by the existing due-publication endpoint,
  not a guaranteed clock-exact Vercel job. Confirm the desired cadence before
  describing it to editors as exact-time scheduling.

See `ADMIN_ACCESS_AND_TESTING.md` for the one-time Supabase steps and the
credentialed acceptance sequence.

## Live Supabase verification — 2026-09-16

The project was checked directly after the audit. The Site URL was corrected
from the obsolete `pb-maitreya.vercel.app` host to
`https://maitreyamag.vercel.app`; the corresponding production and localhost
callback wildcards were added, and the obsolete redirect URLs were removed.
Email/password sign-in is enabled and public sign-up is disabled.

Both user-selected accounts, `activenewly@gmail.com` and
`abhishekiitd267@gmail.com`, now have `maitreya_admin=true` in app metadata.
The live policy inspection found legacy broad policies with names beginning
`Authenticated users can manage` and `Authenticated users can ... article
images`; these were removed. A final policy query showed only the MAITREYA
admin write policies for editorial tables, revisions, and Storage.
