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

### TD-04 · Git history contains `.next/` + `node_modules` artifacts — **MITIGATED 2026-08-23**
Untracked from index and excluded going forward; old history untouched (acceptable).

## P1 — Correctness / trust

### TD-05 · Inconsistent inline-format parsers
- Paragraphs use regex lacking `**bold**` (`[slug]/page.tsx:76`); headings use a second parser that has it (line 202). Same markdown renders differently by context.
- **Fix:** superseded entirely by Tiptap JSON rendering (Phase 1).

### TD-06 · Font stack misconfigured
- Calluna loaded but unused (`app/layout.tsx:5-8`); body font "IvarText" declared never loaded → silent Georgia fallback; P22 Mackinac via third-party CDN import (`globals.css:1`) = licensing/reliability/GDPR risk + render-blocking.
- **Fix:** Phase 2 self-hosted pairing.

### TD-07 · Unbounded homepage query
- `page.tsx:189-209` fetches ALL published articles every request, no limit/pagination.
- **Deferred with reason (Phase 0):** homepage ordering is computed client-side over the full set; adding a limit now would silently break editorial ordering. Proper fix = SQL-side ordering + pagination in Phase 3, caching in Phase 5.

## P2 — Maintainability / quality

| ID | Item | Evidence | Fix target |
|---|---|---|---|
| TD-08 | ~5,600 lines near-duplicated admin form code, all inline styles | NewArticleForm vs EditArticleForm | Phase 1 unified ArticleForm |
| TD-09 | DB schema exists only in cloud; no migrations versioned | repo has no SQL files | first schema dump → `supabase/migrations/0001_*.sql` |
| TD-10 | Fake "Most Read" duplicates lead article | `page.tsx:534-586` slice includes index 0 | Phase 2 views RPC |
| TD-11 | Inert UI shipped: newsletter form no handler (`page.tsx:601`), menu button dead (`page.tsx:50-58`), share icons are ◯ chars (`[slug]/page.tsx:816-832`) | violates vision principle #4 ("nothing fake") | phases 3/5/6 |
| TD-12 | No error/loading/not-found boundaries anywhere | absent from app tree | Phase 4 |
| TD-13 | No ESLint config, tests, CI | ~~package.json scripts only~~ **ESLint added Phase 0** (`eslint@8` + `next/core-web-vitals`, `no-img-element` off until Phase 5 image migration); tests + CI still missing | CI Stage 3 |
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
