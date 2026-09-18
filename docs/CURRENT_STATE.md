# Current State

**Last updated:** 2026-09-18 (admin workspace interface redesign)

MAITREYA is a live online magazine (Project Bihar Journal) on Next.js 14 App Router +
Supabase, deployed at **`https://maitreyamag.vercel.app`**. The editorial
loop — write, publish, read — works end-to-end. Production tracks `master`.

The admin interface was redesigned as a coherent editorial workspace on 2026-09-18. The article index, writing layout, media directory, author/section editing, navigation and sign-in presentation changed; the existing business operations and database schema did not.

Homepage presents one unique lead followed by a single uninterrupted story
grid. Up to three manually ordered stories lead that grid, then recent pieces
continue in the same card style. Article pages place identity/byline before
the cover on mobile and retain author context at every width.

---

## Production configuration

| Setting | Status |
|---------|--------|
| `NEXT_PUBLIC_SITE_URL` | Must be `https://maitreyamag.vercel.app` on Vercel |
| `ADMIN_EMAILS` | Optional contact-form recipient; not admin authorization |
| Supabase public signup | Verify disabled in production Auth settings |
| `0006_phase0_security.sql` | Applied |
| `0008_phase3_format.sql` | Applied (article format kicker) |
| `0009_most_read_pipeline.sql` | Verify applied before enabling view receipts |
| `0010_admin_and_newsletter_integrity.sql` | **Founder must apply before this code is deployed** |
| Auth app metadata | Set `maitreya_admin: true` for the one founder account after 0010 |
| `VIEW_HASH_SECRET` | Required for privacy-preserving view receipts |
| `projectbihar.in` in repo | Removed (was hardcoded on old `master`; now env-only) |

---

## What's built and working

- **Homepage:** unique lead + continuous three-column grid, with curated
  positions 2–4 first and recency afterward
- **Article pages:** dual-format renderer, progress, related, read time, responsive author bio
- **Article notes:** optional linked footnote markers + numbered endnotes block in Tiptap
- **Admin:** Tiptap editor, unified ArticleForm, dashboard, media library, taxonomy, revisions, scheduling, ⌘K
- **Discoverability:** archive, sections, authors, search (`noindex`), dynamic sitemap, `/rss.xml`
- **SEO:** per-article metadata, JSON-LD, `metadataBase`, listing canonicals, dynamic sitemap/robots
- **Performance:** ISR 60s, `next/image`, beacon views
- **Database auth:** 0010 restricts editorial rows/RPC/Storage writes to the `maitreya_admin` JWT claim
- **Newsletter:** first-publication-only delivery with retryable per-subscriber records
- **DB migrations:** repository contains migrations through **0010**; confirm
  the live migration history before rollout rather than assuming it.

---

## What remains

- Apply migration 0010, assign the single founder claim, and verify the
  existing newsletter provider/domain configuration.
- Run the authenticated publishing smoke test against a safe staging project
  before production. No live database has been modified by this change set.
- A scheduled article still publishes only on an admin visit or an authorized
  call to `/api/publish-due`; this is not clock-exact scheduling.
- Complete a production build with the real Vercel environment. The local
  placeholder-key build compiles but cannot prerender database-backed routes.
| **Later** | Tags/series after 15+ URLs | Phase 4 |

---

## Verification log (2026-08-26)

- Phase 0–1 implementation: `npx tsc --noEmit` and `npm run lint` passed in session
- After deployment, verify `https://maitreyamag.vercel.app/robots.txt` points
  to the canonical sitemap.
- After deployment, verify `https://maitreyamag.vercel.app/sitemap.xml`
  contains only canonical article URLs.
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
