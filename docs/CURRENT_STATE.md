# Current State

**Last updated:** 2026-08-23 (after Phase 0 execution)
**Rule:** This file always reflects the latest verified state of the repository.
Update it in the same session as any major change (see `AGENT_INSTRUCTIONS.md`).

---

## One-paragraph status

The project is a pre-launch online magazine ("Project Bihar Journal") built on
Next.js 14 App Router + Supabase. The core editorial loop — write, publish,
read — works end-to-end against live Supabase, and **the build now passes**:
Phase 0 (2026-08-23) fixed all 10 TypeScript errors, deleted the dead
`/journal` route, hardened the admin gate behind an `ADMIN_EMAILS` allowlist,
and added ESLint (clean). Remaining gaps: no SEO, search, analytics, or
newsletter infrastructure; admin editor is still textarea-based pending the
Tiptap rebuild.
Composite maturity: **~45% of an MVP-quality publication; ~20% of the world-class bar.**

## Existing features (verified)

| Feature | Evidence |
|---|---|
| Homepage with lead story + story grid | `app/page.tsx` |
| Editorial ordering: featured → editorial_order → date | `app/page.tsx:112-172` |
| Article reading page w/ block renderer | `app/journal/[slug]/page.tsx` |
| Cover + inline images with alt/caption/credit | `app/journal/[slug]/page.tsx`, `NewArticleForm.tsx` uploads |
| Admin password login / sign-out / session gate | `app/admin/login/*`, `SignOutButton.tsx`, `middleware.ts` |
| Admin dashboard table (drafts/published/other) | `app/admin/page.tsx` |
| Create/edit article: paragraph, heading, quote, list, link, image blocks | `app/admin/new/NewArticleForm.tsx`, `app/admin/edit/[slug]/EditArticleForm.tsx` |
| Draft preview page | `app/admin/preview/[id]/page.tsx` |
| Featured flag + editorial order via cloud RPC | `NewArticleForm.tsx:1033-1094` (`set_article_editorial_order`) |
| Design system CSS, 18 sections incl. mobile + admin | `app/globals.css` (1,487 lines) |

## Partially implemented

| Feature | Gap |
|---|---|
| Inline text formatting | `**bold**` breaks inside paragraphs — parser at `app/journal/[slug]/page.tsx:76` lacks `**` support while headings use a different parser (line 202) |
| "Most Read" section | Fake: re-slices editorial order (`page.tsx:542`), duplicates lead article, no real view data |
| Related stories | Latest-3 by date, not related-by-category (`[slug]/page.tsx:572-591`) |
| Fonts | Calluna loaded via `next/font/local` but never referenced; body font "IvarText" declared but never loaded → silent Georgia fallback; P22 Mackinac pulled from third-party CDN (`globals.css:1`) |
| EditArticleForm | Assumed parity with NewArticleForm; not exhaustively line-reviewed (~3,200 lines, heavy duplication) |

## Missing entirely

SEO per-article metadata · OG/Twitter cards · sitemap/robots/RSS · JSON-LD ·
custom 404/error/loading boundaries · search · category pages · author pages ·
paginated archive · reading time/progress · analytics/views · media library UI ·
authors/categories management UI · autosave · revisions · scheduled publishing ·
newsletter backend (form renders, submits nowhere) · working menu drawer ·
working share buttons (currently literal ◯ characters) · tests · CI · lint config ·
versioned DB migrations.

## Known issues (blocking)

None blocking the build. Watch items:

1. ~~ADMIN_EMAILS not yet configured~~ — **resolved 2026-08-23**: founder email
   configured in `.env.local`; server warning verified gone, allowlist active.
2. `.next/` and `node_modules/` untracked from git (2026-08-23); old history
   still contains them — acceptable.
3. `next-env.d.ts` remains tracked despite .gitignore listing it (pre-existing; cosmetic).

## Verification log (Phase 0, 2026-08-23)

- `npx tsc --noEmit` → exit 0 (was 10 errors)
- `npm run lint` → clean (ESLint 8 + next/core-web-vitals)
- `npm run build` → green, 7 routes + middleware compiled
- Production smoke (`next start`, port 3111):
  - `/` → 200, masthead + live Supabase data rendered
  - `/journal/does-not-exist` → 404 as designed
  - `/admin` without session → redirected to `/admin/login` (gate intact)
  - `/admin/login` → 200
  - Server log shows ADMIN_EMAILS security warning when unset

## Current priorities (locked sequence)

Master roadmap phases 0→7 (see `ROADMAP.md`): **Phase 0 ✅ complete.**
Next up: **1 Writing experience** → **2 Reader experience** →
**3 Dashboard + discoverability** → **4 SEO** → **5 Performance** →
**6 Newsletter** → **7 Power tools**.

## Project status snapshot

| Area | % complete | Basis |
|---|---|---|
| Search | 0% | No code exists |
| Analytics | 0% | No tracking exists |
| SEO | ~10% | Static title/description only (`app/layout.tsx:10-13`) |
| Editorial workflow | ~25% | Draft/publish + ordering only |
| Infrastructure | ~45% | Green build + lint + smoke-verified; still no CI/tests/migrations |
| Performance | ~30% | Fully dynamic SSR, unbounded queries, raw `<img>` |
| Security | ~65% | Allowlist gate shipped (unset = permissive + loud warning); RLS still unverified from repo |
| Accessibility | ~35% | Semantic instincts present; no skip links/focus system |
| CMS/admin | ~55% | CRUD+uploads+preview done; duplication everywhere |
| Public frontend | ~70% | Core works; dead route removed; inert elements remain |
| Authentication | ~90% | Full loop + authorization allowlist; pending founder sets ADMIN_EMAILS |
| UX | ~50% | Strong visual base; broken affordances betray it |
