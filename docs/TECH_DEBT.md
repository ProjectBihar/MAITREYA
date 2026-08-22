# Technical Debt Register

**Last updated:** 2026-08-23 (post Phase 0)
Ranked by severity. Every item carries evidence and a remediation pointer into `ROADMAP.md`.

---

## Resolved

### TD-01 · Build fails: 10 TypeScript errors — **RESOLVED 2026-08-23 (Phase 0)**
Fixes applied: `Footer` extracted to `app/components/Footer.tsx` (illegal page
export removed); `mediaId?/url?` added to image ContentBlock variant in
`app/journal/[slug]/page.tsx`; `url?: string` added to image type in
`NewArticleForm.tsx`. Verified: `tsc --noEmit` exit 0, `npm run build` green.

### TD-02 · Admin authorization gap — **RESOLVED 2026-08-23 (Phase 0)**
`middleware.ts` now requires the authenticated user's email to appear in the
comma-separated `ADMIN_EMAILS` env allowlist; non-admins are bounced to login
with `denied=1` (surfaced as a message on `app/admin/login/page.tsx`).
Accepted tradeoff recorded in DECISIONS.md D-12: while ADMIN_EMAILS is unset,
any authenticated user still passes, but a console warning fires per request and
a visible alert banner renders in the dashboard. Founder must set the variable.

### TD-03 · Dead route with broken imports — **RESOLVED 2026-08-23 (Phase 0)**
`app/journal/page.tsx` deleted. Real paginated archive lands in Phase 3.

## Open

### TD-18 · Migration 0002 (view counts) not yet applied to cloud DB
`supabase/migrations/0002_article_views.sql` is written but must be run by the
founder in the Supabase SQL editor. Until applied: `increment_article_views`
RPC errors silently per article view, and homepage Most Read uses its
recency-minus-lead fallback. No user-visible breakage.

### TD-04 · Git history contains `.next/` + `node_modules` artifacts — **MITIGATED 2026-08-23**
Untracked from index and excluded going forward; old history untouched (acceptable).

## P1 — Correctness / trust

### TD-05 · Inconsistent inline-format parsers
- Paragraphs used a regex lacking `**bold**` while headings used a second parser with it.
- **RESOLVED 2026-08-23:** single shared parser (`lib/content-model.ts → parseInlineSegments`)
  now feeds both legacy rendering and legacy→Tiptap conversion; bold renders everywhere.

### TD-06 · Font stack misconfigured — **RESOLVED 2026-08-23 (Phase 2)**
Third-party CDN import removed; phantom IvarText references removed.
Self-hosted via `next/font/local`: **Newsreader** variable (display+text,
OFL) + **Tiro Devanagari Hindi** reserved for Hindi edition (D-08/D-15).
Verified: zero `onlinewebfonts` refs in built CSS; both font CSS vars present.

### TD-07 · Unbounded homepage query
- `page.tsx:189-209` fetches ALL published articles every request, no limit/pagination.
- **Deferred with reason (Phase 0):** homepage ordering is computed client-side over the full set; adding a limit now would silently break editorial ordering. Proper fix = SQL-side ordering + pagination in Phase 3, caching in Phase 5.

## P2 — Maintainability / quality

| ID | Item | Evidence | Fix target |
|---|---|---|---|
| TD-08 | ~5,600 lines near-duplicated admin form code, all inline styles | NewArticleForm vs EditArticleForm | **RESOLVED 2026-08-23:** both deleted; unified `ArticleForm` + `useArticleForm` hook (~700 lines total) with design-system classes |
| TD-09 | DB schema exists only in cloud; no migrations versioned | repo has no SQL files | first schema dump → `supabase/migrations/0001_*.sql` |
| TD-10 | Fake "Most Read" duplicates lead article | `page.tsx:534-586` slice includes index 0 | Phase 2 views RPC |
| TD-11 | Inert UI shipped: newsletter form no handler (`page.tsx:601`), menu button dead (`page.tsx:50-58`), share icons are ◯ chars (`[slug]/page.tsx:816-832`) | violates vision principle #4 ("nothing fake") | phases 3/5/6 |
| TD-12 | No error/loading/not-found boundaries anywhere | absent from app tree | Phase 4 |
| TD-13 | No ESLint config, tests, CI | ~~package.json scripts only~~ **ESLint added Phase 0** (`eslint@8` + `next/core-web-vitals`, `no-img-element` off until Phase 5 image migration); tests + CI still missing | CI Stage 3 |
| TD-14 | Fully dynamic SSR + zero caching strategy | no revalidate/export flags on public pages | Phase 5 ISR |
| TD-15 | Raw `<img>` + CSS-background images; no lazy loading, no transforms | throughout public pages | Phase 5 next/image |
| TD-16 | RLS policies unverifiable from repo | no SQL in version control | TD-09 fix documents policies |

## P3 — Strategic gaps (tracked, not debt proper)

### TD-19 · Footnote support deferred (Phase 2 scope decision)
Free-tier Tiptap has no footnotes extension; a custom node + renderer pair is
queued. Essays can carry sources as inline links meanwhile (Aeon-style).

Analytics absence · search absence · accessibility systemic layers (skip link,
focus-visible system, reduced-motion) · i18n groundwork · institutional pages.
Each is scheduled in ROADMAP stages rather than remediated ad hoc.

### TD-17 · Editor block drag-reordering deferred (Phase 1 scope decision)
Tiptap's polished drag-handle is a Pro (paid) extension; a hand-rolled
ProseMirror drag layer is high-risk for marginal gain at solo scale.
Block reordering today: cut/paste, ⌘Z history, slash-menu insertion.
Revisit if/when D-09's ₹0 constraint lifts or custom implementation is warranted.

---

**Rule:** new debt discovered during work gets a TD-number here *in the same session*,
with severity honestly assigned. Debt without an owner phase does not get merged silently.
