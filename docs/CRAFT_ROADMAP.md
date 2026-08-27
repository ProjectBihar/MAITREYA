# Craft-first roadmap — MAITREYA

**Last updated:** 2026-08-27  
**North star:** editorial excellence, aesthetic coherence, intellectual credibility, world-class reading — **not** traffic, engagement, or revenue.

This document **replaces** `IMPLEMENTATION_PLAN.md` as the sequencing guide for product work. Keep the old file as historical growth-plan notes; do not execute its remaining Phase 4–6 monetisation/SEO sequence.

**Constraints:** no custom domain; Vercel; Resend; solo builder. Fonts stay **Calluna** (body) and **P22 Mackinac W01 Book 500** (headlines).

---

## Resume here

1. **Phase A** (type honesty) — ✅ implemented 2026-08-27. Redeploy to see self-hosted Mackinac.  
2. Then **Phase B** (quiet surfaces).  
3. Then **Phase C** (journal object, not feed).  
4. **Postpone** Most Read, donate, tags, GSC-as-project, Plausible-as-project.

Live: `https://pb-maitreya.vercel.app`  
Brand on public surfaces: **MAITREYA** only (retire “PROJECT BIHAR JOURNAL” / “H-panel” from reader-facing pages).

---

## Audit (compressed)

### What already meets the bar
- Lead story + painterly covers; paper field; Mackinac display intent.
- Article column: ~21px / 1.5 Calluna, ~640px measure, drop cap, centred pull quotes, reading time, progress bar.
- CMS is sufficient: Tiptap, autosave, media, authors, sections, revisions, schedule.
- Trust pages exist (About, Masthead, Ethics, Privacy, Contact).
- Stack is right-sized: Next 14 App Router, Supabase, ISR 60s, fail-closed admin.

### Gaps versus Aeon / Noema / Big Think (as *journals*, not startups)
| Area | Finding |
|------|---------|
| **Type** | CSS requests Mackinac **500**; CDN file is Book **400**. Logo/drop cap use **600**. Kickers/bylines/footer/share chrome are **Arial**. Editor preview is **Georgia**. |
| **Homepage** | After the lead, *every* remaining essay dumps into a grid, then **Most Read** repeats three of them. Newsletter block is a product CTA. That is a feed with a magazine hat. |
| **Chrome** | Hamburger hides sections; header Follow is a **pill**; article has four circular share buttons *before* the essay; subscribe again mid-page. |
| **Identity** | Error/404/loading/login still say **PROJECT BIHAR JOURNAL**. Contact email `hello@pb-maitreya.vercel.app` cannot receive mail. |
| **Essay object** | Cover locked to **4:5** crop beside title (essay starts late). No designed tables. No footnotes. Dual homepage card markup vs `StoryGrid`. |
| **Tech debt that affects craft** | Render-blocking Mackinac `@import`. Dual Tiptap/legacy content (acceptable to keep on read). Docs (`FEATURE_INVENTORY`) stale vs shipped SEO/RSS. |

### Architecture (keep)
Vercel Hobby + Supabase + Resend is enough. Do not add a second ESP, a membership vendor, or an analytics product until the object is quiet. Newsletter double opt-in stays; it should not drive homepage composition.

---

## Scoring (this plan)

| Score | Means |
|-------|--------|
| 5 | Changes how the journal feels on first read |
| 4 | Removes clutter or unifies identity |
| 3 | Craft after the essay is quiet |
| 2 | Editor-only |
| 1 | Ops / later |

Effort: **S** hours · **M** 1–3 days · **L** a week+.

---

## Phase A — Make the type honest  ✅

| # | Work | Score | Effort | Status |
|---|------|-------|--------|--------|
| A1 | Self-host **P22 Mackinac W01 Book 500**; remove CDN `@import`; use weight 500 only | 5 | S–M | ✅ |
| A2 | Retire Arial on **public** chrome (kickers, bylines, meta, footer labels) — Calluna | 5 | M | ✅ |
| A3 | Logo + drop cap at 500, not 600 | 4 | S | ✅ |
| A4 | Tiptap `.pj-prose` uses Calluna + Mackinac (writer sees the page) | 4 | S | ✅ |

**Done when:** a stranger cannot tell the display face from a fallback Georgia/Arial mash.

---

## Phase B — Quiet the surfaces

| # | Work | Score | Effort |
|---|------|-------|--------|
| B1 | Homepage: lead + **6–9** essays. **Remove Most Read.** Letter below the fold or footer only | 5 | S |
| B2 | Header: text Follow (no pill). Desktop: 3–5 section names in the masthead | 4 | M |
| B3 | Article: one share affordance (text or end-of-essay). Subscribe **once**, after the last paragraph | 4 | S |
| B4 | One name: **MAITREYA** on 404, error, loading, login eyebrow | 4 | S |
| B5 | Contact: Resend-verified address **or** a form — never a fake `@vercel.app` mailbox | 4 | S |

---

## Phase C — Editorial object, not feed

| # | Work | Score | Effort |
|---|------|-------|--------|
| C1 | Issue / featured set: 1 lead + 3 supporting; remainder Archive-only | 5 | M |
| C2 | Article opener: title → dek → byline/date → art at human scale (not always 4:5) | 4 | M |
| C3 | Designed tables, lists, notes | 4 | M |
| C4 | Footnotes **or** Sources block in editor + renderer | 4 | L |
| C5 | Single story-card component (delete homepage duplicate markup) | 3 | S |

---

## Phase D — Quiet technology

| # | Work | Score | Effort |
|---|------|-------|--------|
| D1 | Mackinac self-host also helps LCP (kills render-blocking `@import`) | 4 | (with A1) |
| D2 | A11y: one link per card; heading order; `lang`; skip target on article | 3 | S |
| D3 | GitHub Action: `tsc` + lint on push | 3 | S |
| D4 | Stay on Resend; `NEWSLETTER_FROM=MAITREYA <onboarding@resend.dev>` until a domain | 3 | — |
| D5 | Confirm migration **0008** (format) applied — format kicker is identity | 3 | S |

---

## Postpone / refuse

- Most Read, view-count theatre, “trending”
- Donate, membership, sponsors
- Tags, series CMS, co-byline tables (until 15+ essays *and* a reason)
- GSC / Plausible as a *project* (optional later; not a phase)
- Comments, personalization, apps, AI search
- Command palette / dashboard analytics leaking to the public site
- Hindi edition before one committed Hindi essay + Devanagari pairing
- Custom domain work until you actually buy one

---

## Later, still journal-shaped

Print-like issue PDF · author pages as short essays · one-essay letter design · reprint partnerships · Mackinac italic if licensed · Hindi with real pairing.

---

## Solo sequence

```
Week 1  A1–A4, B4, B5     type + name
Week 2  B1–B3             quiet homepage + article
Week 3  C1–C3             issue logic + essay object
Week 4+ C4                footnotes if the writing needs them
```

Do not reopen growth/monetisation phases until a stranger would call this a **journal** before they call it a **site**.
