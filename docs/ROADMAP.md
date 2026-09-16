# Roadmap

**Last updated:** 2026-08-23
Sequencing locked in `DECISIONS.md` D-03/D-10. Phases execute 0→7; each phase
gates on the Definition of Done in `AGENT_INSTRUCTIONS.md`.

---

## Stage framework

| Stage | Meaning | Exit criterion |
|---|---|---|
| 1. MVP | A real magazine someone can read and the founder can run | Green build, live deploy, zero broken affordances |
| 2. Professional Publication | Reads and operates like a serious indie magazine | WYSIWYG newsroom + working newsletter + discoverability |
| 3. World-Class Publication | The NYT/Aeon/Noema bar for craft, reach, trust | Lighthouse ≥90, OG cards live, institutional pages, analytics loop |
| 4. Industry-Leading Platform | Reference archive for Bihar ideas; membership-ready | Hindi edition, membership path, anthology tooling |

## Stage 1 — MVP (Phases 0–2)

### Phase 0 — Stabilize ✅ COMPLETE (2026-08-23)
- ~~Fix all 10 TS errors~~ · ~~Untrack `.next/`~~ · ~~Delete dead route~~ · ~~ESLint~~ · ~~Admin allowlist (D-12)~~
- **Verified:** tsc 0 · lint clean · build green · production smoke passed

### Phase 1 — Writing experience ✅ COMPLETE (2026-08-23)
- ~~Tiptap editor~~ (bubble/slash menus, inline images, autosave, ⌘S/⌘↵)
- ~~Unified ArticleForm~~ (~700 lines replacing ~5,600) · ~~Dual-format renderer (D-13)~~ · ~~Admin shell~~
- **Verified:** tsc 0 · lint clean · build green · editor harness 18/18

### Phase 2 — Reader experience ✅ CORE COMPLETE (2026-08-23)
- ~~Self-hosted Calluna~~ (next/font) + ~~P22 Mackinac~~ (CDN) — founder pairing (D-17)
- ~~Drop caps~~ · ~~Reading progress~~ · ~~Read time~~ · ~~Related-by-section~~ · ~~Most Read (no lead duplication)~~
- ~~Optional linked footnotes/endnotes~~ — custom Tiptap nodes shipped 2026-09-16
- **Verified:** tsc 0 · lint clean · build green

## Stage 2 — Professional Publication (Phases 3, 6)

### Phase 3 — Command center + discoverability ✅ COMPLETE (2026-08-23)
- ~~Rich dashboard~~ (thumbnails, chips, filters, search, publish-toggle/duplicate/delete)
- ~~Media library~~ · ~~Authors & sections management~~ · ~~Paginated archive~~ · ~~Section pages~~ · ~~Author pages~~ · ~~Search~~ · ~~Working menu~~
- **Verified:** tsc 0 · lint clean · build green

### Phase 6 — Newsletter ✅ COMPLETE
- ~~`newsletter_subscribers` table + RLS~~ (migration 0004) · ~~Subscribe API route~~ · ~~Client form~~
- ~~Email provider integration~~ · ~~confirm/unsubscribe~~ · ~~first-publication send~~ · ~~retryable per-recipient delivery state~~
- **Done when:** publishing emails every active subscriber once, exactly once

## Stage 3 — World-Class Publication (Phases 4, 5, 7 + trust layer)

### Phase 4 — SEO & distribution ✅ COMPLETE (2026-08-23)
- ~~Per-article metadata + canonicals~~ · ~~JSON-LD NewsArticle~~
- ~~`@vercel/og` installed~~ · ~~`sitemap.xml` / `robots.txt`~~
- ~~Custom 404 / error / loading boundaries~~
- ~~`next.config.mjs`~~ (image domains configured)
- Institutional trust pages: About, Masthead, Ethics & Corrections, Privacy/Terms, Contact — deferred to Phase 5/6
- **Verified:** tsc 0 · lint clean · build green · articles serve OG+JSON-LD · sitemap/robots render · custom 404 active
- **Done when:** every article ships full metadata; share-cards render beautifully — **MET**

### Phase 5 — Performance ✅ COMPLETE (2026-08-23)
- ~~Bounded queries~~ — homepage lead and paged cards ordered by publication date in SQL, newest-first; Editor’s Picks remain separately curated
- ~~ISR~~ — cookie-free public Supabase client (`lib/supabase/public.ts`); home + article pages cached at `revalidate = 60` (`s-maxage=60, stale-while-revalidate` verified live)
- ~~Instant invalidation~~ — `/api/revalidate` (admin-only, mirrors middleware auth) fired from save/publish-toggle/delete; archive/section/author/search remain dynamic (searchParams-driven)
- ~~`next/image`~~ — homepage lead art, story cards (incl. StoryGrid), article covers; inline body images lazy-loaded (`loading="lazy"`); `remotePatterns` configured in `next.config.mjs`
- ~~View counting relocated~~ — server-side RPC call replaced by `<ViewCounter />` beacon → `/api/views`, keeping article pages cacheable
- **Verified:** tsc 0 · lint clean · build green · prod smoke: home serves `s-maxage=60` + `_next/image` URLs · category/author/archive/article 200 · `/api/views {"ok":true}` · `/api/revalidate` 401 without session
- Lighthouse/CWV measurement not run locally (no headless Chrome in this environment) — founder should run PageSpeed Insights against the deployed URL; remaining render-blocking item is the accepted CDN font import (TD-06)

### Phase 7 — Power tools ← **NEXT**

### Phase 7 — Power tools ✅ COMPLETE (2026-08-23)
- ~~Revision history~~ — `article_revisions` table (migration 0005); snapshots auto-captured on every publish, before every restore, plus manual Snapshot button; RevisionsPanel in editor with two-step restore; restores are themselves snapshotted (nothing is ever lost)
- ~~Scheduled publishing~~ — `articles.publish_at`; future time turns Publish into Schedule (row stays draft); lazy-eval promotion runs inline on every dashboard visit + `/api/publish-due` (admin-gated); Scheduled chips with countdown in dashboard; promoted states get revision snapshots + instant cache invalidation
- ~~⌘K command palette~~ — Ctrl/Cmd+K overlay: nav commands + debounced article search → jump to editor
- ~~Analytics loop~~ — self-hosted view counts surfaced: per-article views in dashboard rows (beacon-driven via /api/views)
- **Verified:** tsc 0 · lint clean · build green · quote e2e suite passing · prod smoke: home 200 w/ optimized images · publish-due & revalidate 401 unauth · revisions GET-gated
- **Founder action:** apply migration 0005 in Supabase SQL editor

## Stage 4 — Industry-Leading Platform (horizon, unprioritized)

- Hindi edition: locale routing, translated slugs, hreflang, Devanagari typography
- Membership path: free → supporter → member
- Series/collections & anthologies · Audio editions · Webmentions · Public API

## Success criteria ledger

| Gate | Measure |
|---|---|
| Build health | build+lint always green; no TS errors |
| Reader trust | zero inert UI elements shipped |
| Reach | sitemap+RSS+OG live before public launch |
| Speed | CWV green on 4G/mid-tier Android |
| Resilience | any published state recoverable (revisions) |
| Memory | docs updated same-session as major work |
