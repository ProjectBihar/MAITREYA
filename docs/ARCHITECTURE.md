# Architecture

**Last updated:** 2026-09-16 (integrity + editorial refinement)

## 0. Current integrity addendum

- Canonical production origin: `https://maitreyamag.vercel.app`.
- Public home/article reads use the cookie-free Supabase client with 60-second ISR.
- Browser CMS writes remain RLS-based, but migration 0010 requires the one
  founder JWT to carry `app_metadata.maitreya_admin=true`; the same claim
  protects editorial RPC and Storage mutations.
- Homepage order is explicit: position 1 is the unique lead. Positions 2–4
  are manually ordered first in one continuous three-column grid, followed
  by recent stories with the same card treatment. A unique partial index
  prevents duplicate curated positions.
- Send-on-publish runs only on first publication. Article-level and
  per-subscriber delivery rows make provider failures retryable.
- Tiptap JSON now includes optional `footnoteReference` and
  `footnotesBlock` nodes; legacy reads remain supported.

---

## 1. System overview (as built)

```
┌─────────────────────────────────────────────────────────────┐
│                    Vercel (Next.js 14.2 App Router)          │
│                                                              │
│  Public routes (Server Components; ISR where appropriate)    │
│   /                → app/page.tsx         (homepage)         │
│   /journal         → app/journal/page.tsx (archive)         │
│   /journal/[slug]  → article reading page                    │
│   /journal/category/[slug] → section pages                   │
│   /authors/[slug]  → author profile pages                    │
│   /search          → server-side search                      │
│                                                              │
│  API routes                                                  │
│   /api/newsletter  → POST (subscribe; dormant)               │
│                                                              │
│  Admin routes (gated by middleware.ts)                       │
│   /admin, /admin/login, /admin/new,                          │
│   /admin/edit/[slug], /admin/preview/[id],                   │
│   /admin/media, /admin/authors, /admin/sections              │
│                                                              │
│  Client Components write DIRECTLY to Supabase                │
│   (publishable key + RLS)                                    │
└───────────────┬─────────────────────────────────────────────┘
                │ @supabase/ssr (cookie sessions)
                ▼
┌─────────────────────────────────────────────────────────────┐
│                     Supabase (external BaaS)                  │
│   Auth (email+password) · Postgres · Storage                 │
│   Bucket: article-images (public URLs)                       │
│   RPCs: set_article_editorial_order, increment_article_views │
│   Migrations in repo: 0002, 0003, 0004                       │
│   ⚠ Base schema (0001) lives only in cloud                   │
└─────────────────────────────────────────────────────────────┘
```

## 2. Type system

All shared types live in `lib/types.ts` (D-19):

| Type | Purpose |
|---|---|
| `Article` | Full article row shape |
| `Author` | Author record (id, name, bio, avatar_url, slug) |
| `Category` | Category/section record |
| `Media` | Media asset record |
| `ArticleWithData` | Article + resolved author/category/cover |
| `DashboardRow` | Admin dashboard row |
| `StoryCard` | Minimal card shape for StoryGrid |
| `Option` | Dropdown option (authors, categories) |

Content-model types (`TiptapDoc`, `LegacyBlock`, etc.) stay in `lib/content-model.ts`.

## 3. Data flow — publish path

```
Admin form (client) ──▶ Supabase insert (status=published/draft,
                        publishable key + RLS) ──▶ [optional] RPC editorial order
                        ──▶ rollback cleanup of uploaded files on any failure
                        ──▶ router.push(/admin/edit/[slug])
```
Homepage/Article pages read via server client on every request (no caching yet).

## 4. Data flow — image upload path

```
File selected (≤5MB, type-checked)
→ storagePath = folder/timestamp-random.ext
→ Storage.upload(cacheControl=3600)
→ media row inserted (filename, storage_path, alt/caption/credit)
→ on ANY downstream failure: storage.remove + media.delete rollback
```
Public URL derived at render time via `getPublicUrl(storage_path)`.

## 5. Data flow — newsletter subscription

```
Homepage form ──POST──▶ /api/newsletter ──INSERT──▶ newsletter_subscribers
                        (validates email)          (RLS: anon can INSERT)
                        returns success/error      (no email sending yet)
```

## 6. Inferred database relationships

```
articles ──author_id──▶ authors(id, name, bio, avatar_url, slug)
articles ──category_id──▶ categories(id, name, slug)
articles ──cover_image_id──▶ media(id, filename, storage_path, alt_text, caption, credit)
content blocks {type:image} ──mediaId──▶ media
newsletter_subscribers (id, email unique, status, subscribed_at, confirmed_at, unsubscribed_at)
```

## 7. Component / module map

| Module | Role |
|---|---|
| `lib/types.ts` | Canonical shared types |
| `lib/supabase/server.ts` | Cookie-bound server client |
| `lib/supabase/client.ts` | Browser client (admin writes) |
| `lib/supabase/upload.ts` | Image upload with rollback |
| `lib/content-model.ts` | Tiptap/legacy type definitions + inline parsing |
| `lib/render-content.tsx` | Dual-format article renderer |
| `lib/stories.ts` | Hydrated story-card queries (archive/section/author/search) |
| `lib/slug.ts` | Slug generation utility |
| `middleware.ts` | `/admin/*` gate + login redirect |
| `app/components/` | Shared UI (PublicHeader, Footer, StoryGrid, NewsletterForm, ReadingProgress) |
| `app/admin/components/` | Admin UI (ArticleForm, TiptapEditor, MediaLibrary, DashboardTable, etc.) |
| `app/globals.css` | Entire design system (19 sections) |

## 8. Infrastructure decisions in force

| Decision | Rationale |
|---|---|
| Vercel hosting | ISR, @vercel/og, zero-ops; hobby tier free |
| Supabase single-BaaS | Auth+DB+Storage under one free tier |
| Newsletter API route | Stores to DB; provider is a config swap (D-18) |
| Shared type system | Single source of truth, no drift (D-19) |
| Fully dynamic rendering | Correctness over speed pre-launch; ISR in Phase 5 |
| ₹0 constraint | DECISIONS.md D-09 — governs every dependency choice |

## 9. Security model

- Publishable (anon) key in browser is by design; safety depends on Supabase RLS.
- Service-role key: never in code (server-side only when needed).
- Admin gate: Supabase `app_metadata.maitreya_admin` claim in middleware, APIs, and RLS. `ADMIN_EMAILS` is only a contact-form recipient list.
- Newsletter: anon can INSERT to `newsletter_subscribers`; no SELECT (admin-only).
