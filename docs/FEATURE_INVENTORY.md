# Feature Inventory

**Last updated:** 2026-08-23
Status legend: **Complete** · **Partial** (works but flawed) · **Missing** (not built) · **Designed** (spec locked in DECISIONS.md, not yet coded)

| # | Feature | Status | Description | Dependencies | Priority |
|---|---|---|---|---|---|
| 1 | Magazine homepage | Complete | Lead story + story grid + Most Read + newsletter section | Supabase queries | — |
| 2 | Editorial ordering engine | Complete | featured → editorial_order → published_at sort; client-side sort `app/page.tsx:112-172` | articles.featured/editorial_order columns | — |
| 3 | Article reading page | Complete | Title, subtitle, kicker, cover, meta, body, more-stories, footer | block renderer (#7) | — |
| 4 | Content-block renderer (public) | Partial | paragraph/heading/quote/list/link/image from jsonb; `**bold**` broken in paragraphs (`[slug]/page.tsx:76`); mediaId TS errors | content schema | P1 (replaced by Tiptap JSON renderer in Phase 1) |
| 5 | Cover image w/ caption + credit | Complete | `[slug]/page.tsx:757-789`; graceful fallback art | media table, Storage | — |
| 6 | Inline article images | Partial | Renders with caption/credit; blocked by TS type gap (mediaId not declared) | media table | P1 |
| 7 | Related stories ("More from…") | Partial | Latest-3 by date, ignores category (`[slug]/page.tsx:572-591`) | articles query | P2 (Phase 2: related-by-category) |
| 8 | "Most Read" section | Partial | Fake — re-slices editorial order, duplicates lead (`page.tsx:542`) | views counter (missing) | P2 (Phase 2: real RPC counter) |
| 9 | Header / publication masthead | Complete | Static header w/ logo + Follow link | — | — |
| 10 | Menu drawer / sections nav | Missing | Menu button renders but does nothing (`page.tsx:50-58`) | categories | P1 (Phase 2/3) |
| 11 | Social follow links | Complete | Hardcoded X/Twitter URL | — | — |
| 12 | Share buttons | Missing | Three literal ◯ characters (`[slug]/page.tsx:816-832`) | none | P2 (Phase 5/6 era) |
| 13 | Newsletter capture form | Designed→Missing backend | Form renders, no submit handler (`page.tsx:601`) | subscribers table, API routes | P1 (Phase 6 design locked D-07) |
| 14 | Newsletter send-on-publish | Designed | Route Handler trigger + idempotency flag + provider abstraction (Brevo live / Resend dormant) | API routes, Brevo account | P1 (Phase 6) |
| 15 | Footer | Complete | Logo, tagline, explore/follow links | — | — |
| 16 | Reading time estimate | Missing | — | content parse | P2 (Phase 2) |
| 17 | Reading progress bar | Missing | — | client component | P2 (Phase 2) |
| 18 | Drop caps / pull-quote typography | Missing | — | CSS only | P2 (Phase 2) |
| 19 | Footnotes | Missing | Not in content schema | Tiptap extension | P2 (Phase 2) |
| 20 | Search | Missing | Nothing exists | index strategy | P2 (Phase 3) |
| 21 | Category archive pages | Missing | `/journal/category/[slug]` | categories table (exists) | P1 (Phase 3) |
| 22 | Author profile pages | Missing | Bio data already modeled (`authors.bio/avatar_url`) | authors table (exists) | P1 (Phase 3) |
| 23 | Paginated journal archive | Missing | `/journal` route is dead code instead | pagination | P1 (Phase 3) |
| 24 | Per-article SEO metadata | Missing | Site has one static title/description | metadata API | P1 (Phase 4) |
| 25 | OG/Twitter cards + dynamic OG images | Missing | — | @vercel/og | P1 (Phase 4) |
| 26 | sitemap.xml / robots.txt | Missing | — | Next conventions | P1 (Phase 4) |
| 27 | RSS feed | Missing | — | route handler | P2 (Phase 4) |
| 28 | JSON-LD NewsArticle schema | Missing | — | metadata work | P2 (Phase 4) |
| 29 | Custom 404 / error / loading boundaries | Missing | Default Next pages in use | — | P1 (Phase 4) |
| 30 | Admin login (email/password) | Complete | `admin/login/LoginForm.tsx`, redirects with `?next=` | Supabase Auth | — |
| 31 | Admin session gate middleware | Partial | Gates on *any* authenticated user — no role check (`middleware.ts:44-55`) | role model (missing) | **P0 security fix** |
| 32 | Sign out | Complete | `SignOutButton.tsx` | — | — |
| 33 | Admin dashboard listing | Complete | Drafts/Published/Other tables, counts | articles query | Upgrade in Phase 3 |
| 34 | Create article (all 6 block types) | Complete | `NewArticleForm.tsx` (~2.4k lines) | — | Replaced Phase 1 |
| 35 | Edit article | Complete* | `EditArticleForm.tsx` (~3.2k lines); *assumed parity, not exhaustively reviewed | — | Merged Phase 1 |
| 36 | Draft preview page | Complete | `preview/[id]/page.tsx` renders draft blocks server-side | — | Restyle Phase 1 |
| 37 | Publish flow | Complete | Save draft / Publish buttons; sets status+published_at | — | Newsletter hook added Phase 6 |
| 38 | Cover upload → Storage + media row | Complete | With rollback cleanup on failure (`NewArticleForm.tsx:544-614`) | bucket `article-images` | — |
| 39 | Inline image upload | Complete | Same pattern incl. failure rollback | same | — |
| 40 | Image metadata capture (alt/caption/credit) | Complete | Enforced at editor level | media table | — |
| 41 | Featured + editorial order UI | Complete | Checkbox + numeric order; DB RPC assigns positions | RPC `set_article_editorial_order` | — |
| 42 | WYSIWYG editor (Tiptap) | Designed | Native JSON storage replaces ContentBlock model; bubble/slash menus, autosave, shortcuts | @tiptap/* MIT | **P1 (Phase 1)** |
| 43 | Unified ArticleForm | Designed | Deletes ~5,600 duplicated lines across two forms | #42 | P1 (Phase 1) |
| 44 | Autosave drafts | Missing | Debounced PATCH + saved pill | #42 | P1 (Phase 1) |
| 45 | Media library UI | Missing | `media` table exists; zero management UI | grid UI | P2 (Phase 3) |
| 46 | Authors/categories management UI | Missing | Tables exist; no CRUD screens | forms | P2 (Phase 3) |
| 47 | Revision history | Missing | Snapshot-on-publish + restore | revisions table | P2 (Phase 7) |
| 48 | Scheduled publishing | Missing | Lazy-evaluation pattern designed (₹0 cron-free) | publish_at column | P2 (Phase 7) |
| 49 | Per-article SEO fields panel | Missing | Feeds #24 | articles meta columns | P2 (Phase 4/7) |
| 50 | ⌘K command palette | Missing | — | — | P3 (Phase 7) |
| 51 | Analytics / view counting | Missing | Views RPC designed for Most Read | RPC | P2 (Phase 2) |
| 52 | i18n readiness (Hindi) | Designed | Devanagari font pairing reserved; copy centralization planned before locale routing | fonts | P3 (Stage 4) |

**Totals:** 22 Complete · 9 Partial · 19 Missing · 4 Designed (of 52 tracked features)
