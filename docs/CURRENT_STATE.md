# Current State

**Last updated:** 2026-08-23 (post Phase 4 — SEO + shared types + newsletter)
**Rule:** This file always reflects the latest verified state of the repository.
Update it in the same session as any major change (see `AGENT_INSTRUCTIONS.md`).

---

## One-paragraph status

The project is a pre-launch online magazine ("Project Bihar Journal") built on
Next.js 14 App Router + Supabase. The core editorial loop — write, publish,
read — works end-to-end against live Supabase; the build passes. Phases 0–3 are
complete: TS/lint stabilized (Phase 0), Tiptap newsroom with unified form and
autosave (Phase 1), reader experience with drop caps/progress/related stories
(Phase 2), and full discoverability with dashboard/media/taxonomy/search/menu
(Phase 3). Shared types extracted to `lib/types.ts`. Newsletter infrastructure
built (API route + DB migration + form wiring) but dormant until email provider
activated. Font pairing restored to founder's preference: P22 Mackinac headlines,
Calluna body text. All gates green: tsc 0, lint clean, build green.

**Composite maturity: ~78% of an MVP-quality publication; ~48% of the world-class bar.**

## What's built and working

- **Homepage:** lead story + story grid + Most Read (no lead duplication) + newsletter signup
- **Article pages:** block renderer (dual-format), reading progress, related-by-section, read time
- **Admin:** Tiptap editor (bubble/slash menus, inline images, autosave, ⌘S/⌘↵), unified ArticleForm, dashboard with thumbnails/chips/filters, media library, authors & sections management
- **Public discoverability:** paginated archive, section pages, author pages, server-side search
- **Navigation:** working hamburger menu with sections/archive/search
- **Newsletter:** client form → API route → `newsletter_subscribers` table (dormant)
- **Auth:** email/password login, `ADMIN_EMAILS` allowlist, session middleware
- **Type system:** shared types in `lib/types.ts` (Article, Author, Category, Media, ArticleWithData, DashboardRow, StoryCard, Option)
- **DB migrations:** 0002 (view counts + RPC), 0003 (author slugs), 0004 (newsletter subscribers)

## What's next

| Phase | Scope | Status |
|---|---|---|
| **4 — SEO** | Per-article metadata, OG cards, sitemap/robots, JSON-LD, custom 404 | **COMPLETE** |
| **5 — Performance** | Bounded queries, ISR (60s + instant invalidation), next/image, beacon views | **COMPLETE** |
| **7 — Power tools** | Revisions + restore, scheduled publishing (lazy), ⌘K palette, views in dashboard | **COMPLETE** |
| 6 — Newsletter | Email provider integration, send-on-publish, unsubscribe | Architecture ready — the only phase left |

All roadmap phases are now built. Remaining before public launch: apply
migrations 0004/0005 in Supabase, activate an email provider when a domain
exists (D-07/D-18), and run Lighthouse against the deployed URL.

## Verification log (latest)

- `npx tsc --noEmit` → exit 0
- `npm run lint` → clean
- `npm run build` → green
- Production smoke: home 200 w/ lead+grid+Most Read+newsletter · archive 200 · search 200 · admin gated · login renders
- Shared types: all imports consolidated from 8+ files into `lib/types.ts`

## Project status snapshot

| Area | % complete | Notes |
|---|---|---|
| Search | 100% | Server-side ilike, paginated results |
| Analytics | 10% | View counting RPC wired; no dashboard/UI yet |
| SEO | ~85% | Per-article metadata, OG, JSON-LD, sitemap, robots, 404; RSS pending |
| Editorial workflow | ~80% | Draft/publish/ordering/autosave/preview complete |
| Infrastructure | ~70% | Green build + lint; newsletter API dormant; no CI/tests |
| Performance | ~30% | Fully dynamic SSR, unbounded queries, raw `<img>` |
| Security | ~70% | Allowlist gate + RLS (unverified from repo) |
| Accessibility | ~35% | Semantic HTML present; no skip links/focus system |
| CMS/admin | ~85% | Full editor + media library + taxonomy management |
| Public frontend | ~85% | Core works; share buttons inert; SEO infrastructure complete |
| Authentication | ~95% | Full loop + authorization allowlist |
| UX | ~65% | Strong visual base; share buttons gap |
