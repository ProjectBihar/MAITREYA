# Decision Log

**Format:** Date · Decision · Rationale · Alternatives considered · Status
**Rule:** every significant architectural/product/infrastructure decision is recorded here.
Agents must consult this log BEFORE changing architecture.

---

## D-01 · 2026-08-23 — Deployment target: Vercel
- **Rationale:** ISR, `@vercel/og` OG-image generation, zero-ops; hobby tier free (₹0 constraint).
- **Alternatives:** VPS self-host (adapter work, loses edge primitives), undecided/portable static.
- **Status:** Adopted.

## D-02 · 2026-08-23 — Editor engine: Tiptap, native JSON storage
- **Decision:** Tiptap (MIT core) as the writing surface; articles.content stores Tiptap JSON; public renderer rewritten to render it.
- **Rationale:** best ecosystem/smoothness for a world-class bar; native storage beats permanent bidirectional bridging.
- **Alternatives:** EditorJS; polish existing textareas (never reaches bar).
- **Status:** Adopted.

## D-03 · 2026-08-23 — Phase reorder: admin before reader-typography
- **Rationale:** Tiptap migration changes the content format the public renderer consumes; polishing the old renderer first would be thrown away.
- **Status:** Adopted (0→1→2→3→4→5→6→7).

## D-04 · 2026-08-23 — Admin visual direction: light editorial
- **Rationale:** continuity with the journal's paper aesthetic; single-theme focus beats split effort.
- **Status:** Adopted.

## D-05 · 2026-08-23 — Keep all E3 power features
- **Rationale:** all headline features are cheap at this scale and define newsroom maturity.
- **Status:** Adopted.

## D-06 · 2026-08-23 — Newsletter trigger: Route Handler (Option A)
- **Decision:** after successful publish insert, admin form calls `/api/newsletter/send`; idempotency via `articles.newsletter_sent`.
- **Rationale:** keeps RLS-based client flow intact; Edge-Function webhook adds Deno complexity.
- **Status:** Adopted.

## D-07 · 2026-08-23 — Newsletter provider: Brevo live, Resend dormant
- **Decision:** `lib/newsletter/provider.ts` interface keyed off `EMAIL_PROVIDER` env var; Brevo active (no domain needed); Resend dormant until custom domain.
- **Rationale:** founder has no domain but wants domain-ready architecture; both ₹0.
- **Status:** Adopted.

## D-08 · 2026-08-23 — Language posture: English-first, Hindi-ready
- **Rationale:** bilingual later; reserve Devanagari font pairing and centralized copy now.
- **Status:** Adopted.

## D-09 · 2026-08-23 — Hard constraint: ₹0 infrastructure
- **Decision:** no paid services anywhere. Explicitly excluded until revisited: real-time collaboration, multi-user role systems, comments platform, paid APIs.
- **Status:** Adopted (standing constraint).

## D-10 · 2026-08-23 — Institutional memory system adopted
- **Decision:** `/docs/*` files are persistent project memory; same-session update protocol.
- **Status:** Adopted.

## D-11 · 2026-08-23 — Roadmap stage framework locked
- MVP → Professional Publication → World-Class Publication → Industry-Leading Platform.
- **Status:** Adopted.

## D-12 · 2026-08-23 — Admin authorization: env allowlist
- **Decision:** Superseded by D-27: the founder's `app_metadata.maitreya_admin=true` claim is the single admin authority across the app and database. `ADMIN_EMAILS` remains only for contact messages.
- **Status:** Updated; founder must keep exactly one claimed account.

## D-13 · 2026-08-23 — Content-format transition: dual-format read, self-healing writes
- **Decision:** renderer supports both legacy block arrays AND Tiptap JSON indefinitely.
- **Status:** Implemented.

## D-14 · 2026-08-23 — Editor scope: drag-handle deferred
- Tiptap's drag-handle is paid; cut/paste + ⌘Z + slash-menu shipped instead.
- **Status:** Adopted (TD-17).

## D-15 · 2026-08-23 — Type system: Newsreader + Tiro Devanagari (superseded by D-17)
- **Status:** Superseded. Founder restored original pairing.

## D-16 · 2026-08-23 — Headless browser verification as standing practice
- Client-side behaviors verified via `scripts/e2e-editor.mjs` against dev-only harness.
- **Status:** Adopted.

## D-17 · 2026-08-23 — FOUNDER OVERRIDE: original typefaces restored
- **Decision:** P22 Mackinac headlines (CDN), Calluna body (next/font/local). Most Read restored to original composition. Header Search link removed.
- **Rationale:** founder preference outranks architectural preference on aesthetics.
- **Status:** Adopted. TD-06 accepted.

## D-18 · 2026-08-23 — Newsletter infrastructure: built, dormant
- **Decision:** Full stack created (API route + DB migration 0004 + client form) but no email provider activated. The API stores signups to `newsletter_subscribers` table and returns success. When a domain and provider are configured, flip `EMAIL_PROVIDER` and add sending logic to the API route.
- **Rationale:** architecture-first approach — schema and API ready, provider is a config swap. Avoids domain dependency while keeping the code honest.
- **Status:** Adopted. Migration 0004 must be applied in Supabase SQL editor.

## D-19 · 2026-08-23 — Shared type system: canonical types in lib/types.ts
- **Decision:** Article, Author, Category, Media, ArticleWithData, DashboardRow, StoryCard, and Option types consolidated into `lib/types.ts`. All page components and admin modules import from this single source.
- **Rationale:** eliminates 8+ duplicate type definitions; type drift becomes impossible; single place to add fields.
- **Status:** Adopted.

## D-20 · 2026-08-23 — Phase 4 SEO infrastructure
- **Decision:** Per-article `generateMetadata` with OG/Twitter cards + JSON-LD NewsArticle; dynamic `sitemap.ts` + `robots.ts`; custom `not-found.tsx` + `error.tsx` + `loading.tsx`; `next.config.mjs` for image domains. `@vercel/og` installed for future dynamic OG images.
- **Rationale:** every article must ship full metadata before public launch; share-cards are a distribution channel; custom error boundaries prevent default Next.js pages leaking.
- **Alternatives:** Static OG images (lower quality); no JSON-LD (misses Google News potential).
- **Status:** Adopted. Phase 4 complete.

## D-21 · 2026-08-23 — Performance architecture: public client + ISR + beacon views
- **Decision:** (1) New cookie-free `lib/supabase/public.ts` client for all public read paths — the SSR cookie client's `cookies()` call was silently forcing dynamic rendering everywhere. (2) Homepage + article pages run ISR at `revalidate = 60`. (3) Instant invalidation via `/api/revalidate` POST (auth now mirrors the shared admin claim), fired from admin writes. (4) View counting moved from server render to `<ViewCounter />` client beacon → `/api/views` so cached pages don't freeze counters. (5) Homepage editorial ordering computed in SQL, bounded `.limit(50)`.
- **Rationale:** biggest CWV levers first; publish→live latency drops from "next request after rebuild" to instant; bounded query removes the table-scan time bomb.
- **Tradeoffs:** listing pages (archive/sections/authors/search) remain dynamic because pagination is searchParams-driven — revisit if they need caching; a saved draft can take up to 60s to appear publicly if the revalidate call fails (fire-and-forget by design).
- **Status:** Adopted. Phase 5 complete.

## D-22 · 2026-08-23 — Phase 7 power tools: revisions, lazy scheduling, ⌘K
- **Decision:** (1) `article_revisions` table; snapshots on every publish, pre-restore, and manual Snapshot button; restore always preserves the overwritten state. (2) Scheduled publishing via `articles.publish_at`: future time converts Publish→Schedule (row stays draft); promotion is LAZY — runs inline on dashboard visits and via admin-gated `/api/publish-due`; no cron, no paid scheduler (D-09). (3) ⌘K palette with nav + article search. (4) Analytics = self-hosted view_count surfaced in dashboard rows.
- **Rationale:** editorial mistakes must be recoverable before launch; ₹0 constraint rules out external schedulers/analytics vendors; founder's own visits are a reliable clock at solo scale.
- **Tradeoffs:** scheduled pieces publish only when someone opens the dashboard (or /api/publish-due is hit) — acceptable pre-launch; revisions capped at 12 listed, unlimited stored.
- **Status:** Adopted. Phase 7 complete. Migration 0005 pending founder apply.

## D-23 · 2026-08-23 — Auth recovery + published-article save fix
- **Decision:** (1) Added full password-reset flow: Forgot Password link on login → `resetPasswordForEmail` → `/auth/callback` (code exchange) → `/admin/reset-password` (client-side `updateUser`). Middleware exempts reset-password from auth gating. (2) Fixed published articles being silently demoted to draft on save — two root causes: edit page query was missing `publish_at` (schedule info lost on load), and autosave called `persist("draft")` unconditionally. Now autosave preserves the article's current status. (3) Login page fully styled to match editorial design system.
- **Rationale:** password recovery is table-stakes for any authenticated app; the published→draft bug was silently destroying editorial state; login page had zero CSS (classes existed but were never styled).
- **Status:** Adopted.

## D-24 · 2026-08-23 — Authenticated QA suite + slash menu fix + migration SQL file
- **Decision:** (1) Created `scripts/qa-auth.mjs`: 76-check authenticated suite covering full article lifecycle (create → edit → publish → unpublish → republish → duplicate → delete), status preservation across saves, revision panel, scheduling button behavior, ⌘K palette, inline author create, editor marks/commands. Uses chip-state polling (not toast text) for status assertions, direct URL navigation for public pages, migration pre-flight probe to gate unimplemented checks, and startup cleanup to prevent orphaned test articles from breaking row targeting. (2) Fixed slash menu blockquote-in-list no-op: `applySlashItem` now detects when the toggle is a no-op (e.g., `toggleBlockquote` inside empty list-item paragraph), lifts out of the list, and retries. (3) Fixed Schedule/Publish button label swap: dynamically shows "Schedule" when future `publish_at` is set on an unpublished article. (4) Added author/category creation resilience: fallback retry without `slug` column when PGRST204 detected (migration 0003 unapplied). (5) Created `supabase/migrations/0003_and_0005_consolidated.sql` consolidating migrations 0003 (author slugs) and 0005 (article_revisions + publish_at) for founder to apply.
- **Rationale:** 120 automated checks were insufficient — the authenticated lifecycle (the core editorial workflow) had zero automated coverage. The slash-menu bug caused silent failures inside list items. All fixes maintain backward compatibility with missing migrations (graceful fallbacks).
- **Status:** Adopted. Migrations 0003+0005 pending founder apply.

## D-25 · 2026-08-23 — Cover-pipeline integrity rules
- **Decision:** (1) A freshly-uploaded cover is rolled back ONLY when the article write itself fails; featured-RPC or revision-snapshot failures must never destroy a live media link. (2) QA must verify server truth, not UI echoes — qa-auth now asserts articles.cover_image_id in the DB, media.alt_text/credit equal the typed values, and storage serves the publicUrl with HTTP 200, plus a no-duplicate-upload regression on resave. (3) Client state is treated as volatile: beforeunload guard when dirty; success toasts name cover upload explicitly.
- **Rationale:** a founder cover upload was silently lost (save ran without the attached file after hot-reload state loss) and every prior suite stayed green because the cover check asserted literal true. Silent data loss is the worst editorial failure mode.
- **Status:** Adopted. qa-auth 90/90 · qa-public 43/43 · build green.

## D-26 · 2026-08-27 — Most Read ranks unique human views, not raw hits
- **Decision:** Keep `articles.view_count` as the ranking column. Record views through `/api/views` only when the reader is visible, not a bot, and not rate-limited. Persist a hashed `(article, viewer, UTC day)` receipt in `article_view_receipts` (migration 0009) so refresh/spam cannot inflate the rail. Homepage Most Read is a dedicated query excluding the lead, with recency fallback if `view_count` is missing or all zeros.
- **Rationale:** A Most Read rail that repeats the lead or counts crawlers is fake social proof. Unique-per-day is honest at this scale without storing IPs.
- **Status:** Adopted. Founder must apply `0009_most_read_pipeline.sql` in Supabase (0002 still required).

## D-27 · 2026-09-16 — Database-enforced single administrator
- **Decision:** editorial table policies, revision policies, Storage writes, editorial-order RPCs, Next.js pages, and admin APIs all require the Supabase JWT app-metadata claim `maitreya_admin=true`.
- **Rationale:** application middleware cannot protect direct Supabase calls. One founder is the only intended writer.
- **Status:** Implemented in migrations 0010/0012; claim must be assigned before access.

## D-28 · 2026-09-16 — First-publication newsletter with durable delivery state
- **Decision:** publishing immediately sends once per article. Completion is recorded only after every confirmed recipient succeeds; per-recipient successes survive retries.
- **Rationale:** Substack-like immediacy without a pre-send lock that can permanently suppress failed or partial delivery.
- **Status:** Implemented in migration 0010 and `lib/newsletter/notify-publish.ts`.

## D-29 · 2026-09-16 — Homepage curation contract
- **Decision:** curated position 1 is the unique lead; positions 2–4 are manually selected supporting stories; a smaller latest tier follows.
- **Rationale:** the front page must communicate judgement rather than expose an equal-weight database feed.
- **Status:** Implemented.

## D-30 · 2026-09-16 — Optional formal endnotes in native Tiptap JSON
- **Decision:** editors may insert linked inline footnote markers and a numbered endnotes block. Articles that do not need notes remain unchanged.
- **Rationale:** serious essays need durable citations, but notes remain an editorial choice.
- **Status:** Implemented with MIT-core custom Tiptap nodes.

## D-31 · 2026-09-16 — Restore the continuous homepage grid
- **Decision:** retain the unique lead and manual ordering for positions 2–4,
  but show every non-lead story in one uninterrupted, equal-treatment grid.
  Remove the separate “In This Issue” and “Latest” tiers and the desktop
  section rail, following the founder's reference screenshot.
- **Rationale:** the original quieter grid better matches MAITREYA's editorial
  identity; explicit tier labels and mismatched card sizes felt over-designed.
- **Status:** Implemented, superseding the tier presentation in D-29.
