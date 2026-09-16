# Technical Debt Register

**Last updated:** 2026-09-16 (post-audit integrity pass)
Ranked by severity. Every item carries evidence and a remediation pointer into `ROADMAP.md`.

---

## Resolved

### TD-01 · Build fails: 10 TypeScript errors — **RESOLVED 2026-08-23 (Phase 0)**
Fixes applied: `Footer` extracted to `app/components/Footer.tsx`; image-block
types fixed. Verified: `tsc --noEmit` exit 0, `npm run build` green.

### TD-02 · Admin authorization gap — **RESOLVED 2026-08-23 (Phase 0)**
`middleware.ts` and admin APIs require the same `maitreya_admin` claim as RLS.
Status: implemented in code; verify the founder claim and migration 0012 in Supabase.

### TD-03 · Dead route with broken imports — **RESOLVED 2026-08-23 (Phase 0)**
`app/journal/page.tsx` deleted; real paginated archive shipped in Phase 3.

### TD-05 · Inconsistent inline-format parsers — **RESOLVED 2026-08-23 (Phase 1)**
Single shared parser (`lib/content-model.ts → parseInlineSegments`) feeds both
legacy rendering and legacy→Tiptap conversion; bold renders everywhere.

### TD-08 · ~5,600 lines near-duplicated admin form code — **RESOLVED 2026-08-23 (Phase 1)**
Both forms deleted; unified `ArticleForm` + `useArticleForm` hook (~700 lines)
with design-system classes.

### TD-10 · Fake "Most Read" duplicates lead article — **RESOLVED 2026-08-23**
Homepage now uses `remainingArticles.slice(0,3)` for Most Read, excluding the lead.

### TD-11 · Inert UI elements — **PARTIALLY RESOLVED**
- Newsletter form: wired to API route (Phase 3+). Dormant but functional (D-17).
- Menu button: replaced with working `<details>` dropdown (Phase 3).
- Share buttons: still literal ◯ characters — remains open.

## Open

### TD-06 · Font stack via third-party CDN — **ACCEPTED BY FOUNDER (D-17)**
P22 Mackinac loaded from CDN; Calluna via next/font/local. Risks (licensing
opacity, CDN availability, render-blocking import) are known and accepted.
Revisit only if founder reconsiders.

### TD-07 · Unbounded homepage query — **RESOLVED 2026-08-23 (Phase 5)**
Homepage ordering moved into PostgREST (`featured DESC → editorial_order ASC
→ published_at DESC`) with `.limit(50)`; the client-side sort was deleted.
Index 0 of the result is the editorial lead by construction.

### TD-09 · DB schema exists only in cloud; no base migration versioned
`supabase/migrations/` has 0002–0004 but no `0001_initial.sql`. Cloud-only schema
means repo cannot reconstruct the database. Fix: dump cloud schema.

### TD-12 · No error/loading/not-found boundaries
Absent from app tree. Ships default Next.js pages. Fix target: Phase 4.

### TD-13 · No tests or CI
ESLint added Phase 0. Tests + CI still missing. Target: Stage 3.

### TD-14 · Fully dynamic SSR + zero caching — **RESOLVED 2026-08-23 (Phase 5)**
Cookie-free public client + `revalidate = 60` ISR on homepage and article pages;
instant invalidation via admin-only `/api/revalidate` on every write. Listing
pages stay dynamic (searchParams-driven pagination).

### TD-15 · Raw `<img>` + CSS-background images — **RESOLVED 2026-08-23 (Phase 5)**
`next/image` now serves lead art, story cards (StoryGrid), and article covers
(optimized URLs verified). Inline body images keep plain `<img>` but are lazy-
loaded — editorial images vary in intrinsic size and sit mid-content, where
fixed-dimension optimization adds layout risk for marginal gain.

### TD-16 · RLS policies unverifiable from repo
No SQL in version control. Tied to TD-09 fix.

### TD-18 · Migration 0002 (view counts) not yet applied to cloud DB
`supabase/migrations/0002_article_views.sql` written but must be run by founder
in SQL editor. Until applied: homepage Most Read uses recency fallback.
**Also apply 0009** (`article_view_receipts` + `record_article_view`) for unique-per-day counting. `/api/views` falls back to 0002 until 0009 exists.

### TD-19 · Footnote support deferred — **RESOLVED 2026-09-16**
Custom MIT-core `FootnoteReference` and `FootnotesBlock` nodes provide linked
markers, numbered endnotes, backlinks, editor styling, and public rendering.

### TD-20 · Author URLs derive from names — **RESOLVED 2026-09-16**
Stored slugs remain stable on rename; migration 0010 repairs legacy malformed
space-containing slugs. Future intentional slug changes still require redirects.

### TD-22 · Editorial mutations are not fully transactional
Article write, revision snapshot, homepage-order RPC, revalidation, and email
delivery remain separate operations. 0010 makes authorization/delivery durable
and the UI reports partial homepage/snapshot failures, but a single transactional
server-side publication command remains the long-term fix target.

### TD-21 · Type definitions now shared but `ExistingArticle` remains local
`app/admin/components/useArticleForm.ts` still defines `ExistingArticle`
separately (it includes `cover_url` and typed `content`). Minor — could
extend `Article` from `lib/types.ts` in future cleanup.

## P3 — Strategic gaps

Analytics absence · accessibility systemic layers (skip link, focus-visible,
reduced-motion) · i18n groundwork · institutional pages. Each scheduled in
ROADMAP stages rather than remediated ad hoc.
