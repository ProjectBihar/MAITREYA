# Technical Debt Register

**Last updated:** 2026-08-23
Ranked by severity. Every item carries evidence and a remediation pointer into `ROADMAP.md`.

---

## P0 — Blocking / security

### TD-01 · Build fails: 10 TypeScript errors
- **Evidence:** `npx tsc --noEmit` output (2026-08-23):
  - `app/page.tsx` exports `Footer` (illegal extra page export)
  - `app/admin/new/NewArticleForm.tsx(2001,2003)` — `block.url` not on image block type
  - `app/journal/[slug]/page.tsx(279-282,372-373)` — `block.mediaId` missing from image ContentBlock variant
  - `app/journal/page.tsx(3,4)` — import paths wrong (`../../../lib/…`, `../../page`)
- **Impact:** `npm run build` cannot pass; deploy blocked.
- **Fix:** Phase 0 (shared `lib/content-blocks.ts`, component extraction).

### TD-02 · Admin authorization gap
- **Evidence:** `middleware.ts:44-55` gates `/admin/*` on *any* authenticated user; no role or allowlist check. Any Supabase signup gains full editorial control.
- **Fix:** Phase 0 — allowlist table or `role` claim checked in middleware.

### TD-03 · Dead route with broken imports
- **Evidence:** `app/journal/page.tsx` — wrong relative depth, phantom `params.slug` on static route (always 404s), hardcoded story links.
- **Fix:** delete in Phase 0; resurrect as real paginated archive in Phase 3.

## P1 — Correctness / trust

### TD-04 · `.next/` build artifacts tracked in git
- Committed before `.gitignore` existed; pollutes every status/diff.
- **Fixed:** untracked via `git rm -r --cached .next` (Batch 1, 2026-08-23). History still contains artifacts — acceptable.

### TD-05 · Inconsistent inline-format parsers
- Paragraphs use regex lacking `**bold**` (`[slug]/page.tsx:76`); headings use a second parser that has it (line 202). Same markdown renders differently by context.
- **Fix:** superseded entirely by Tiptap JSON rendering (Phase 1).

### TD-06 · Font stack misconfigured
- Calluna loaded but unused (`app/layout.tsx:5-8`); body font "IvarText" declared never loaded → silent Georgia fallback; P22 Mackinac via third-party CDN import (`globals.css:1`) = licensing/reliability/GDPR risk + render-blocking.
- **Fix:** Phase 2 self-hosted pairing.

### TD-07 · Unbounded homepage query
- `page.tsx:189-209` fetches ALL published articles every request, no limit/pagination.
- **Fix:** bounded queries in Phase 0 cleanup; full pagination Phase 3; caching Phase 5.

## P2 — Maintainability / quality

| ID | Item | Evidence | Fix target |
|---|---|---|---|
| TD-08 | ~5,600 lines near-duplicated admin form code, all inline styles | NewArticleForm vs EditArticleForm | Phase 1 unified ArticleForm |
| TD-09 | DB schema exists only in cloud; no migrations versioned | repo has no SQL files | first schema dump → `supabase/migrations/0001_*.sql` |
| TD-10 | Fake "Most Read" duplicates lead article | `page.tsx:534-586` slice includes index 0 | Phase 2 views RPC |
| TD-11 | Inert UI shipped: newsletter form no handler (`page.tsx:601`), menu button dead (`page.tsx:50-58`), share icons are ◯ chars (`[slug]/page.tsx:816-832`) | violates vision principle #4 ("nothing fake") | phases 3/5/6 |
| TD-12 | No error/loading/not-found boundaries anywhere | absent from app tree | Phase 4 |
| TD-13 | No ESLint config, tests, CI | package.json scripts only | Phase 0 (lint), Stage 3 (CI) |
| TD-14 | Fully dynamic SSR + zero caching strategy | no revalidate/export flags on public pages | Phase 5 ISR |
| TD-15 | Raw `<img>` + CSS-background images; no lazy loading, no transforms | throughout public pages | Phase 5 next/image |
| TD-16 | RLS policies unverifiable from repo | no SQL in version control | TD-09 fix documents policies |

## P3 — Strategic gaps (tracked, not debt proper)

Analytics absence · search absence · accessibility systemic layers (skip link,
focus-visible system, reduced-motion) · i18n groundwork · institutional pages.
Each is scheduled in ROADMAP stages rather than remediated ad hoc.

---

**Rule:** new debt discovered during work gets a TD-number here *in the same session*,
with severity honestly assigned. Debt without an owner phase does not get merged silently.
