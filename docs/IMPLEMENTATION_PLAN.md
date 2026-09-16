# Implementation Plan — MAITREYA

**Last updated:** 2026-09-16
**Purpose:** Phased plan ranked by business impact vs engineering effort. Resume here after a break.

**Related:** `docs/ROADMAP.md` (original build phases 0–7), `docs/CURRENT_STATE.md` (verified repo state).

---

## Resume here (next session)

### Production today

| Item | Value |
|------|--------|
| **Live URL** | `https://maitreyamag.vercel.app` |
| **Custom domain** | None planned for now — **do not use `projectbihar.in`** (not owned) |
| **Env (Vercel)** | `NEXT_PUBLIC_SITE_URL=https://maitreyamag.vercel.app` (no trailing slash) |
| **Env (Vercel)** | `ADMIN_EMAILS` — optional contact recipient, not an admin gate |
| **Env (Vercel)** | `VIEW_HASH_SECRET` — long random server-only value |
| **Supabase** | Public sign-up **disabled** |
| **Migration** | `0006` applied · run **`0007`** (newsletter) + **`0008`** (format) if not yet |

### Next engineering work → **Phase 4** (or deploy Phase 3 first)

Phase 3 complete locally (OG cards, format field, a11y, bot views, Plausible hook, login `?next=`). Footnotes (3.3) deferred. Say *"implement Phase 4"* when catalog has 15+ URLs, or *"commit Phase 3"* to ship.

---

## North-star metrics (90 days)

| Goal | Measure | Target |
|------|---------|--------|
| **Growth** | Organic sessions + indexed URLs | Sitemap lists every published slug; GSC when domain exists |
| **Engagement** | Confirmed subscribers + mail sent | Weekly digest or send-on-publish; unsubscribe works |
| **Revenue** | Owned audience (not paywall) | Clean list + trust pages before any donate/sponsor ask |

**Do not build in 90 days:** comments, personalization, full Hindi, membership tiers, audio, apps, AI search.

---

## Scoring legend

| Impact | Meaning |
|--------|---------|
| 5 | Blocks launch, indexing, or the retention loop (email) |
| 4 | Material SERP / share / trust lift |
| 3 | Quality / engagement |
| 2 | Craft; small audience effect |
| 1 | Internal / hygiene |

**Effort:** S = hours · M = 1–3 days · L = a week+

---

## Phase 0 — Launch integrity ✅ COMPLETE (2026-08-26)

*Ship before you promote the URL.*

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 0.1 | Fail-closed admin claim; disable public signup | 5 | S | ✅ |
| 0.2 | Schema dump `0001`; `0006_phase0_security.sql`; reconcile migrations | 5 | M | ✅ |
| 0.3 | Renderer: `articleImage`, `horizontalRule`; `collectMediaIds` | 5 | S | ✅ |
| 0.4 | Author URLs: stored `slug` only (`lib/author-url.ts`) | 4 | S | ✅ |
| 0.5 | Most Read: `view_count` sort (exclude lead) | 4 | S | ✅ |
| 0.6 | `BASE_URL` from `NEXT_PUBLIC_SITE_URL` (no hardcoded domain) | 5 | S | ✅ |
| 0.7 | Block SVG uploads; JSON-LD / renderer safety | 3 | S | ✅ |

**Key files:** `lib/admin-auth.ts`, `lib/site.ts`, `lib/render-content.tsx`, `lib/media-safety.ts`, `middleware.ts`, `supabase/migrations/0006_phase0_security.sql`

---

## Phase 1 — Get discovered ✅ COMPLETE (2026-08-26)

*Largest organic-growth gap was the static 3-URL sitemap.*

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 1.1 | Dynamic sitemap (articles, sections, authors; `lastmod` = `published_at`) | 5 | S–M | ✅ |
| 1.2 | RSS `/rss.xml` (latest 50) | 4 | S | ✅ |
| 1.3 | `metadataBase`; listing canonicals; search `noindex` | 4 | M | ✅ |
| 1.4 | JSON-LD: `WebSite`, publisher logo, author URLs | 3 | S | ✅ |
| 1.5 | Google Search Console | 4 | S | ⏸ deferred (no custom domain yet) |
| 1.6 | Footer: Archive, sections, Search, RSS | 3 | S | ✅ |

**Key files:** `app/sitemap.ts`, `app/rss.xml/route.ts`, `lib/discovery.ts`, `lib/seo.ts`, `app/components/Footer.tsx`

---

## Phase 2 — Retention + institution ← **NEXT**

*Only engagement loop that compounds; prerequisite for revenue.*

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 2.1 | About, Masthead, Contact, Privacy (static pages) | 4 | M | ✅ |
| 2.2 | Email provider: confirm, send (digest or on-publish), unsubscribe | 5 | L | ✅ |
| 2.3 | Rate-limit subscribe; stop email oracle | 3 | S | ✅ |
| 2.4 | Ethics / corrections page + optional `corrected_note` / `updated_at` | 4 | M | ✅ |
| 2.5 | CMS meta description (dek) separate from standfirst | 3 | S | ✅ |

**Existing infra:** `newsletter_subscribers` (migration 0004), `app/api/newsletter/route.ts`, footer form (dormant sender).

**Suggested order:** 2.1 → 2.2 → 2.3 → 2.4 → 2.5

---

## Phase 3 — Shareability and session quality

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 3.1 | OG cards (`@vercel/og` or real dimensions) | 4 | M | ✅ |
| 3.2 | Format enum on articles (not hardcoded `ESSAY ·`) | 3 | S | ✅ |
| 3.3 | Sources block or footnotes in editor + renderer | 3 | L | ✅ |
| 3.4 | View count: bot filter or de-emphasize | 2 | M | ✅ |
| 3.5 | Skip link, `:focus-visible`, reduced motion | 2 | S | ✅ |
| 3.6 | Plausible/Fathom or GSC-only analytics | 3 | S | ✅ |
| 3.7 | Login `?next=` + safer auth redirect | 1 | S | ✅ |

---

## Phase 4 — Model for growth (after 15+ live URLs)

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 4.1 | Tags + tag pages | 3 | M | ⬜ |
| 4.2 | Series + landing page | 3 | M | ⬜ |
| 4.3 | `article_authors` (co-byline) | 2 | M | ⬜ |
| 4.4 | Manual `article_relations` | 2 | S | ⬜ |
| 4.5 | Immutable category slugs | 3 | S | ⬜ |
| 4.6 | Newsletter `issues` + idempotent send | 3 | M | ⬜ |

---

## Phase 5 — Money (narrow)

*After ~8 letters and trust pages.*

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 5.1 | Support/donate (UPI/Razorpay), no entitlements | 3 | M | ⬜ |
| 5.2 | Membership / paywall / in-article ads | 2* | L | ⬜ defer |
| 5.3 | Hindi edition | 4 long-term | L | ⬜ horizon |

---

## Phase 6 — Platform hygiene (parallel)

| # | Task | Impact | Effort | Status |
|---|------|--------|--------|--------|
| 6.1 | CI: `tsc` + lint + build on push | 3 | S | ⬜ |
| 6.2 | Deduplicate scheduler; one `requireAdmin` | 2 | S | ⬜ |
| 6.3 | Paginate dashboard; bounded media queries | 2 | M | ⬜ |
| 6.4 | Escape PostgREST search `ilike` | 3 | S | ⬜ |
| 6.5 | Self-host Mackinac font (LCP) | 3 | M | ⬜ |
| 6.6 | Playwright in CI | 2 | M | ⬜ |
| 6.7 | Sync stale docs (`FEATURE_INVENTORY`, `DECISIONS.md`) | 2 | S | ⬜ in progress |

---

## Recommended sequence (impact ÷ effort)

1. ~~0.3, 0.1, 0.6, 0.5, 0.4~~ ✅  
2. ~~1.1, 1.2, 0.2~~ ✅ · 1.5 when domain exists  
3. ~~1.3, 1.4, 1.6~~ ✅  
4. ~~2.1 then 2.2~~ ✅  
5. ~~2.4, 2.5, 3.1~~ ✅ (2.5 meta dek in Phase 2)  
6. 6.1, 6.4, 2.3, 0.7 (0.7 done)  
7. ~~3.2, 3.5, 3.6, 3.7~~ ✅ · 3.4 ✅  
8. 3.3 (schedule as its own week) — deferred  
9. 4.x only if catalog growing ← you are here  
10. 5.1 after mail is real  
11. 6.5 if PageSpeed LCP is red  

**Never cut:** 0.1–0.3, 1.1, 2.2.  
**Cut first if scarce:** 3.3, Phase 4, 5.1, 6.6.

---

## 12-week calendar (updated for Vercel host)

```
W1  ✅ Security + inline images + Most Read + author slugs + site URL
W2  ✅ Sitemap + RSS + canonicals + JSON-LD + footer IA
W3  Email provider + confirm + unsubscribe          ← start tomorrow
W4  About / Masthead / Contact / Privacy
W5  OG cards + SEO dek field
W6  Corrections/updated + bot-aware views
W7  Sources/footnotes + format field
W8  A11y + analytics
W9  Tags/series OR partner distribution (if indexed)
W10 Support/donate OR skip if list < ~200
W11 CWV pass + GSC (when domain exists)
W12 Freeze features; publish cadence; plan Q2
```

---

## Cadence

Slow magazine: **~1–4 pieces/month**. After Phase 1, **essays beat more CMS** until you have enough URLs for tags to matter.

---

## Session log

| Date | Work |
|------|------|
| 2026-08-27 | Phase 3: OG cards, article format, skip link, bot view filter, Plausible hook, login `?next=` |
| 2026-09-16 | Audit implementation: canonical host, single-admin RLS claim, durable first-publish mail, curated home, responsive article identity, formal endnotes |
| 2026-09-16 | Founder visual feedback: restored a single continuous homepage story grid and the original masthead; manual order and unique lead remain |
