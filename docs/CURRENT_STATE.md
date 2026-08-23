# Current State

**Last updated:** 2026-08-23 (post authenticated QA + migration file)
**Rule:** This file always reflects the latest verified state of the repository.
Update it in the same session as any major change (see `AGENT_INSTRUCTIONS.md`).

---

## One-paragraph status

The project is a pre-launch online magazine ("Project Bihar Journal") built on
Next.js 14 App Router + Supabase. The core editorial loop — write, publish,
read — works end-to-end against live Supabase; the build passes. All roadmap
phases are built (0–7): TS/lint stabilized, Tiptap newsroom with unified form
and autosave, reader experience with drop caps/progress/related stories, full
discoverability with dashboard/media/taxonomy/search/menu, SEO metadata + OG
cards + JSON-LD, performance via ISR + next/image + beacon views, and power
tools (revisions, scheduled publishing, ⌘K palette, dashboard analytics). Auth
includes password recovery flow. Published articles persist their status on save.
Login page fully styled. Cover pipeline hardened: uploads roll back only on
article-write failure, alt/credit persist to media, unload guard protects
unsaved work. 210 automated checks pass across 5 suites (qa-public 42,
qa-editor 27, qa-admin 46, e2e-quote 5, qa-auth 90 — cover now verified
against live DB + storage). All gates green: tsc 0, lint clean, build green.

**Composite maturity: ~85% of an MVP-quality publication; ~55% of the world-class bar.**

## What's built and working

- **Homepage:** lead story + story grid + Most Read (no lead duplication) + newsletter signup
- **Article pages:** block renderer (dual-format), reading progress, related-by-section, read time
- **Admin:** Tiptap editor (bubble/slash menus, inline images, autosave, ⌘S/⌘↵), unified ArticleForm, dashboard with thumbnails/chips/filters, media library, authors & sections management
- **Public discoverability:** paginated archive, section pages, author pages, server-side search
- **Navigation:** working hamburger menu with sections/archive/search
- **Newsletter:** client form → API route → `newsletter_subscribers` table (dormant)
- **Auth:** email/password login, forgot password → reset flow, `ADMIN_EMAILS` allowlist, session middleware
- **Type system:** shared types in `lib/types.ts`
- **DB migrations:** 0002 (view counts + RPC), 0003 (author slugs), 0004 (newsletter subscribers), 0005 (revisions + publish_at)
- **QA:** 120 automated browser checks across 4 suites (qa-public 42, qa-editor 27, qa-admin 46, e2e-quote 5)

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
- qa-public.mjs → 42/42 ✅ (homepage, articles, optimized images, search, archive, 404, sitemap, robots, newsletter, views)
- qa-editor.mjs → 27/27 ✅ (slug, subtitle, author UI, cover upload, schedule, Tiptap: bold/italic/H2/lists/quote/hr/link/undo/redo/images/⌘S)
- qa-admin.mjs → 46/46 ✅ (login page, reset password validation, auth callback, admin auth gates, API auth gates, public smoke, editor harness)
- e2e-quote.mjs → 5/5 ✅ (slash menu, toolbar, markdown input, roundtrip, no duplication)
- qa-auth.mjs → 90/90 ✅ (login, dashboard CRUD, full article lifecycle, cover upload verified against DB+storage (alt/credit match, HTTP 200, no duplicate on resave), publish/unpublish/republish with frontend verification, duplicate/delete, status preservation, revisions, scheduling, ⌘K, inline author create, editor marks/commands, cleanup incl. cover media)

## Project status snapshot

| Area | % complete | Notes |
|---|---|---|
| Search | 100% | Server-side ilike, paginated results |
| Analytics | 15% | View counting RPC + dashboard column |
| SEO | ~85% | Per-article metadata, OG, JSON-LD, sitemap, robots, 404; RSS pending |
| Editorial workflow | ~90% | Draft/publish/ordering/autosave/preview/revisions/scheduling |
| Infrastructure | ~70% | Green build + lint; newsletter API dormant; no CI/tests |
| Performance | ~85% | ISR 60s + instant invalidation + next/image + beacon views |
| Security | ~75% | Allowlist gate + RLS + auth recovery + password reset |
| Accessibility | ~35% | Semantic HTML present; no skip links/focus system |
| CMS/admin | ~90% | Full editor + media + taxonomy + revisions + scheduling + ⌘K |
| Public frontend | ~85% | Core works; share buttons inert |
| Authentication | ~98% | Full loop + password recovery + authorization allowlist |
| UX | ~70% | Strong visual base; login page styled |

