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
- ~~Fix all 10 TS errors~~ — `Footer` → `app/components/Footer.tsx`; image-block
  types fixed in `[slug]/page.tsx` + `NewArticleForm.tsx`
- ~~Untrack `.next/` from git~~ — done (plus `node_modules/`)
- ~~Delete dead `app/journal/page.tsx`~~
- ~~ESLint config~~ — eslint@8 + next/core-web-vitals, lint clean
- ~~Admin role-gap fix~~ — `ADMIN_EMAILS` allowlist (D-12); founder must set the var
- **Verified:** tsc exit 0 · lint clean · build green · production smoke passed
  (home 200 w/ live data, bad-slug 404, admin gate redirects, login renders)

### Phase 1 — Writing experience ✅ COMPLETE (2026-08-23, drag-reorder deferred → TD-17/D-14)
- ~~Tiptap editor~~ — StarterKit + Link + Placeholder + CharacterCount + custom
  `articleImage` node (mediaId/caption/credit attrs)
- ~~Bubble menu~~ (B/I/H/quote/link popover) · ~~slash menu~~ (7 blocks, keyboard nav) ·
  markdown input rules (via StarterKit) · inline image upload → Storage+`media` ·
  image metadata panel on node selection
- ~~Migration~~ — dual-format strategy instead: shared renderer renders legacy AND
  Tiptap JSON; editor self-heals articles on open/save (D-13)
- ~~Unified ArticleForm~~ — old New/Edit forms (~5.6k duplicated lines) deleted;
  hook + view split; cover upload preserved w/ rollback
- ~~Autosave~~ (edit mode, debounced, silent draft saves) · ~~⌘S / ⌘↵~~ ·
  word count + read-time statusbar · toast system
- ~~Admin shell~~ — route groups (`(shell)` layout w/ sidebar; login & preview bare),
  light-editorial design system (globals.css §19)
- **Verified:** tsc 0 · lint clean · build green (editor routes 290 kB first load) ·
  prod smoke: home 200, bad-slug 404, all /admin/* gated w/ 307, login 200
- **Human check recommended:** exercise the editor in a real browser once before
  relying on it for a live piece (menus, uploads, autosave timing).

### Phase 2 — Reader experience ✅ CORE COMPLETE (2026-08-23; footnotes deferred → TD-19)
- ~~Self-hosted fonts~~ — Newsreader variable + Tiro Devanagari reserve via
  next/font/local; CDN import deleted; CSS vars wired (TD-06 resolved)
- ~~Editorial typography: drop caps~~ on opening paragraph; pull-quote styling
  carried by existing blockquote system
- ~~Reading progress bar~~ (`app/components/ReadingProgress.tsx`, rAF-throttled)
- ~~Read time~~ shipped with Phase 1 renderer
- ~~Related-by-section~~ — same-category first, recency fills remainder
- ~~Real "Most Read"~~ code path live behind migration 0002; graceful fallback
  until founder applies SQL (TD-18); lead-duplication bug fixed regardless
- Footnote blocks: deferred — free-tier Tiptap has no footnotes extension;
  custom implementation queued as TD-19
- **Verified:** tsc 0 · lint clean · build green · CDN refs absent from built CSS ·
  home 200 / bad-slug 404 in prod smoke
- **Human check recommended:** view a longform piece in a browser to judge the
  Newsreader reading rhythm and drop-cap scale by eye.

## Stage 2 — Professional Publication (Phases 3, 6)

### Phase 3 — Command center + discoverability
- Rich dashboard: thumbnails, status chips, filters, duplicate/delete/publish actions
- Media library grid; authors/categories management UI
- Paginated `/journal` archive; category & author pages; client-side search
- **Done when:** every reader journey home→topic→author→article works without dead ends

### Phase 6 — Newsletter (design locked: DECISIONS.md D-06/D-07)
- `subscribers` table + insert-only RLS migration; provider abstraction
  (`EMAIL_PROVIDER`: brevo active, resend dormant); subscribe/unsubscribe/send routes;
  typography-matched email template; publish→blast with idempotency flag + retry;
  domain-day checklist doc
- **Done when:** publishing emails every active subscriber once, exactly once

## Stage 3 — World-Class Publication (Phases 4, 5, 7 + trust layer)

### Phase 4 — SEO & distribution
- Per-article metadata + canonicals; JSON-LD NewsArticle; @vercel/og dynamic OG images;
  sitemap/robots/RSS; per-article SEO panel; custom 404/error/loading
- Institutional trust pages: About, Masthead, Ethics & Corrections, Privacy/Terms, Contact
- **Done when:** every article ships full metadata; share-cards render beautifully

### Phase 5 — Performance
- `next/image` + Supabase transforms; ISR w/ tag revalidation on publish;
  bounded queries everywhere
- **Done when:** Lighthouse performance ≥90 on homepage + article; Core Web Vitals green

### Phase 7 — Power tools
- Revision history (snapshot-on-publish, restore) · scheduled publishing
  (lazy-eval pattern) · ⌘K palette
- Analytics loop: privacy-friendly provider (Plausible/GoatCounter free tiers) or self-hosted counts
- **Done when:** editorial mistakes are recoverable; future-dated pieces publish unattended

## Stage 4 — Industry-Leading Platform (horizon, unprioritized)

- Hindi edition: locale routing, translated slugs, hreflang, Devanagari typography
- Membership path: free → supporter → member (readers-funding model like Aeon/Guardian)
- Series/collections & anthologies; audio editions; webmentions; public API
- Multi-author newsroom features *only if* team grows (revisits D-09 exclusion)

## Success criteria ledger (Stage exit gates)

| Gate | Measure |
|---|---|
| Build health | build+lint always green; no TS errors |
| Reader trust | zero inert UI elements shipped |
| Reach | sitemap+RSS+OG live before public launch |
| Speed | CWV green on 4G/mid-tier Android |
| Resilience | any published state recoverable (revisions) |
| Memory | docs updated same-session as major work |
