# Current State

**Last updated:** 2026-08-27 (Most Read unique-view pipeline)

MAITREYA is a pre-launch online magazine (Project Bihar Journal) on Next.js 14 App Router +
Supabase, deployed at **`https://pb-maitreya.vercel.app`** (no custom domain). The editorial
loop — write, publish, read — works end-to-end. Production currently tracks `master`; feature
work on `cursor/phase-0-1-security-discovery` must be merged to appear live.

Most Read is restored on the homepage. Views are recorded via `/api/views` (bot filter, IP rate
limit, visible-tab beacon) and, after migration **0009**, at most once per hashed reader per UTC
day. Ranking is `view_count` excluding the lead essay.

---

## Production configuration

| Setting | Status |
|---------|--------|
| `NEXT_PUBLIC_SITE_URL` | `https://pb-maitreya.vercel.app` on Vercel |
| `ADMIN_EMAILS` | Set |
| Supabase public signup | Disabled |
| `0006_phase0_security.sql` | Applied |
| `projectbihar.in` in repo | Removed (was hardcoded on old `master`; now env-only) |

---

## What's built and working

- **Homepage:** lead + 6–9 grid + Most Read (unique-view `view_count`, lead excluded) + letter
- **Article pages:** dual-format renderer (`articleImage`, `horizontalRule`), progress, related, read time
- **Admin:** Tiptap editor, unified ArticleForm, dashboard, media library, taxonomy, revisions, scheduling, ⌘K
- **Discoverability:** archive, sections, authors, search (`noindex`), dynamic sitemap, `/rss.xml`
- **SEO:** per-article metadata, JSON-LD, `metadataBase`, listing canonicals, dynamic sitemap/robots
- **Performance:** ISR 60s, `next/image`, beacon views
- **Auth:** allowlist gate (`lib/admin-auth.ts`), password recovery, middleware fail-closed
- **DB migrations:** through 0006 (security); 0004 newsletter table; 0005 revisions/scheduling

---

## What's next

| Priority | Scope | Doc ref |
|----------|--------|---------|
| **1** | Trust pages: About, Masthead, Contact, Privacy | Phase 2.1 |
| **2** | Working newsletter (provider, confirm, unsubscribe) | Phase 2.2 |
| **3** | Ethics/corrections + meta dek field | Phase 2.4–2.5 |
| **4** | OG share cards | Phase 3.1 |
| **Later** | GSC when custom domain purchased | Phase 1.5 |
| **Later** | Tags/series after 15+ URLs | Phase 4 |

---

## Verification log (2026-08-26)

- Phase 0–1 implementation: `npx tsc --noEmit` and `npm run lint` passed in session
- Live: `https://pb-maitreya.vercel.app/robots.txt` → correct sitemap URL
- Live: `https://pb-maitreya.vercel.app/sitemap.xml` → article URLs on Vercel host
- Git: `cursor/phase-0-1-security-discovery` @ `925414e` (QA email cleanup); merged to `master` by founder

---

## Project status snapshot

| Area | % complete | Notes |
|------|------------|-------|
| Launch integrity | ~95% | Phase 0 done; ongoing doc sync |
| Organic discovery | ~80% | Sitemap/RSS live; GSC deferred |
| Newsletter | ~25% | Table + API; no sender |
| Trust / E-E-A-T | ~10% | No institutional pages |
| Editorial workflow | ~90% | Revisions, scheduling, autosave |
| Security | ~85% | Fail-closed admin, RLS migration, signup off |
| SEO on-page | ~75% | Metadata + JSON-LD; OG cards pending |
| Performance | ~85% | ISR + images + beacon views |
| CMS/admin | ~90% | Full newsroom surface |
| Public frontend | ~85% | Core reading experience strong |
