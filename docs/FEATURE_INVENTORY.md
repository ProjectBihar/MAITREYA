# Feature Inventory

**Last updated:** 2026-09-16 (post-audit integrity + editorial refinement)
Status legend: **Complete** · **Partial** (works but flawed) · **Missing** (not built) · **Designed** (spec locked, not yet coded)

| # | Feature | Status | Description | Location |
|---|---|---|---|---|
| 1 | Magazine homepage | Complete | Newest published lead + 12 newest-first cards, Editor’s Picks after six, then More | `app/(public)/(browse)/page.tsx` |
| 2 | Homepage ordering | Complete | `published_at` newest-first, stable creation/id tie-breakers; manual Editor’s Picks remain independent | `lib/home-lead.ts`, `lib/home-grid.ts`, `lib/editor-picks.ts` |
| 3 | Article reading page | Complete | Title, subtitle, kicker, cover, meta, body, related stories, footer | `app/journal/[slug]/page.tsx` |
| 4 | Content-block renderer (dual-format) | Complete | Renders both legacy block arrays AND Tiptap JSON; self-heals on save | `lib/render-content.tsx`, `lib/content-model.ts` |
| 5 | Cover image w/ caption + credit | Complete | Cover + inline images with alt/caption/credit metadata | `app/journal/[slug]/page.tsx` |
| 6 | Inline article images | Complete | Renders with caption/credit; mediaId resolved at render time | `lib/render-content.tsx` |
| 7 | Related stories ("More from…") | Complete | Same-category first, recency fills remainder | `app/journal/[slug]/page.tsx` |
| 8 | "Most Read" section | Complete | Unique-per-day view receipts (0009) + `view_count` rank; lead excluded; recency fallback | `app/page.tsx`, `lib/most-read.ts`, `app/api/views/route.ts` |
| 9 | Header / publication masthead | Complete | PublicHeader with logo + Follow link + working hamburger menu | `app/components/PublicHeader.tsx` |
| 10 | Menu drawer / sections nav | Complete | JS-free `<details>` dropdown with sections/archive/search | `app/components/PublicHeader.tsx` |
| 11 | Social follow links | Complete | Hardcoded X/Twitter URL | `app/components/PublicHeader.tsx` |
| 12 | Share buttons | Missing | Three literal ◯ characters | `app/journal/[slug]/page.tsx` |
| 13 | Newsletter capture form | Complete | Client form → API route → DB insert; dormant (no provider yet) | `app/components/NewsletterForm.tsx`, `app/api/newsletter/route.ts` |
| 14 | Newsletter send-on-publish | Complete | Immediate first-publication send with per-recipient retry state | `lib/newsletter/notify-publish.ts`, migration 0010 |
| 15 | Footer | Complete | Logo, tagline, explore/follow links | `app/components/Footer.tsx` |
| 16 | Reading time estimate | Complete | Computed from word count at render time | `lib/content-model.ts` |
| 17 | Reading progress bar | Complete | rAF-throttled scroll tracker | `app/components/ReadingProgress.tsx` |
| 18 | Drop caps / pull-quote typography | Complete | CSS drop-cap on opening paragraph; blockquote styling | `app/globals.css` |
| 19 | Footnotes | Complete | Optional linked inline markers + numbered endnotes/backlinks | `FootnoteReference.ts`, `FootnotesBlock.ts`, `lib/render-content.tsx` |
| 20 | Search | Complete | Server-side `ilike` over titles + standfirsts | `app/search/page.tsx` |
| 21 | Category archive pages | Complete | `/journal/category/[slug]` with pagination | `app/journal/category/[slug]/page.tsx` |
| 22 | Author profile pages | Complete | `/authors/[slug]` with bio, avatar, articles | `app/authors/[slug]/page.tsx` |
| 23 | Paginated journal archive | Complete | `/journal` with 12/page windowed pager | `app/journal/page.tsx` |
| 24 | Per-article SEO metadata | Missing | Site has one static title/description | Phase 4 |
| 25 | OG/Twitter cards + dynamic OG images | Missing | — | Phase 4 |
| 26 | sitemap.xml / robots.txt | Missing | — | Phase 4 |
| 27 | RSS feed | Missing | — | Phase 4 |
| 28 | JSON-LD NewsArticle schema | Missing | — | Phase 4 |
| 29 | Custom 404 / error / loading boundaries | Missing | Default Next pages in use | Phase 4 |
| 30 | Admin login (email/password) | Complete | LoginForm with `?next=` + `?denied=1` support | `app/admin/login/LoginForm.tsx` |
| 31 | Admin session gate middleware | Complete | JWT admin claim, matched by API and RLS (D-27) | `middleware.ts` |
| 32 | Sign out | Complete | `SignOutButton.tsx` | `app/admin/SignOutButton.tsx` |
| 33 | Admin dashboard listing | Complete | Cover thumbnails, status chips, filter tabs, search-as-filter | `app/admin/(shell)/page.tsx` |
| 34 | Create article (Tiptap) | Complete | Bubble/slash menus, inline images, autosave, ⌘S/⌘↵ | `app/admin/components/ArticleForm.tsx` |
| 35 | Edit article | Complete | Same form, edit mode with autosave | `app/admin/components/ArticleForm.tsx` |
| 36 | Draft preview page | Complete | Server-side render of draft content | `app/admin/preview/[id]/page.tsx` |
| 37 | Publish flow | Complete | Save draft / Publish buttons; status + published_at | `app/admin/components/useArticleForm.ts` |
| 38 | Cover upload → Storage + media row | Complete | With rollback cleanup on failure | `lib/supabase/upload.ts` |
| 39 | Inline image upload | Complete | Same pattern incl. failure rollback | `lib/supabase/upload.ts` |
| 40 | Image metadata capture (alt/caption/credit) | Complete | Enforced at editor level | `app/admin/components/MediaLibrary.tsx` |
| 41 | Homepage curation UI | Complete | Automatic lead/grid; admin manages Editor’s Picks only | `app/admin/(shell)/homepage/page.tsx` |
| 42 | WYSIWYG editor (Tiptap) | Complete | StarterKit + Link + Placeholder + CharacterCount + custom image node | `app/admin/components/TiptapEditor.tsx` |
| 43 | Unified ArticleForm | Complete | Hook + view split; ~700 lines replacing ~5,600 | `app/admin/components/ArticleForm.tsx` |
| 44 | Autosave drafts | Complete | Debounced PATCH + saved pill | `app/admin/components/useArticleForm.ts` |
| 45 | Media library UI | Complete | Multi-upload, inline metadata edits, usage-guarded delete | `app/admin/components/MediaLibrary.tsx` |
| 46 | Authors/categories management UI | Complete | Inline rename/bio edits, slug auto-derivation | `app/admin/(shell)/authors/page.tsx`, `sections/page.tsx` |
| 47 | Revision history | Missing | Snapshot-on-publish + restore | Phase 7 |
| 48 | Scheduled publishing | Missing | Lazy-evaluation pattern | Phase 7 |
| 49 | Per-article SEO fields panel | Missing | Feeds #24 | Phase 4/7 |
| 50 | ⌘K command palette | Missing | — | Phase 7 |
| 51 | Analytics / view counting | Complete | RPC wired; accumulates silently; graceful fallback | Migration 0002 |
| 52 | i18n readiness (Hindi) | Designed | Devanagari font reserved; copy centralization planned | Stage 4 |
| 53 | Shared type system | Complete | Canonical types in `lib/types.ts` | `lib/types.ts` |
| 54 | Newsletter subscription API | Complete | POST handler → DB insert; dormant until provider activated | `app/api/newsletter/route.ts` |
| 55 | Newsletter DB schema | Complete | `newsletter_subscribers` table + RLS policy | Migration 0004 |

**Totals:** 38 Complete · 6 Partial* · 11 Missing · 3 Designed (of 55 tracked features)

*Partial: #4 (bold in paragraphs resolved, mediaId TS gap resolved), #7 (related-by-category shipped), #8 (view counting wired, fallback until 0002 applied), #13 (form + API live, no email provider), #31 (admin gate functional, no role distinction), #42 (drag-handle deferred TD-17)
