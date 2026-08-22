# Architecture

**Last updated:** 2026-08-23

---

## 1. System overview (as built)

```
┌─────────────────────────────────────────────────────────────┐
│                    Vercel (Next.js 14.2 App Router)          │
│                                                              │
│  Public routes (Server Components, dynamic SSR per request)  │
│   /                → app/page.tsx                            │
│   /journal/[slug]  → app/journal/[slug]/page.tsx             │
│                                                                  │
│  Admin routes (gated by middleware.ts session check)         │
│   /admin, /admin/login, /admin/new,                          │
│   /admin/edit/[slug], /admin/preview/[id]                    │
│                                                              │
│  Client Components write DIRECTLY to Supabase                │
│   (anon key + assumed RLS) — no API routes exist today       │
└───────────────┬─────────────────────────────────────────────┘
                │ @supabase/ssr (cookie sessions)
                ▼
┌─────────────────────────────────────────────────────────────┐
│                     Supabase (external BaaS)                  │
│   Auth (email+password) · Postgres · Storage                 │
│   Bucket: article-images (public URLs)                       │
│   RPC: set_article_editorial_order(p_article_id,             │
│        p_featured, p_editorial_order)                        │
│   ⚠ Schema lives ONLY in cloud — zero migrations in repo     │
└─────────────────────────────────────────────────────────────┘
```

## 2. Data flow — publish path (today)

```
Admin form (client) ──▶ Supabase insert (status=published/draft,
                        anon key + RLS) ──▶ [optional] RPC editorial order
                        ──▶ rollback cleanup of uploaded files on any failure
                        ──▶ router.push(/admin/edit/[slug])
Homepage/Article pages read via server client on every request
(no caching layer, no ISR, no revalidation)
```

## 3. Data flow — image upload path

```
File selected (≤5MB, type-checked)
→ storagePath = folder/timestamp-random.ext   (covers/ | inline/)
→ Storage.upload(cacheControl=3600)
→ media row inserted (filename, storage_path, alt/caption/credit)
→ on ANY downstream failure: storage.remove + media.delete rollback
Public URL derived at render time via getPublicUrl(storage_path)
```

## 4. Inferred database relationships

Reconstructed from query usage; **not versioned anywhere in the repo**.

```
articles ──author_id──▶ authors(id, name, bio, avatar_url)
articles ──category_id──▶ categories(id, name, slug)
articles ──cover_image_id──▶ media(id, filename, storage_path,
                                    alt_text, caption, credit)
content blocks {type:image} ──mediaId──▶ media
articles(status: draft|published, featured bool,
         editorial_order int, published_at timestamptz,
         content jsonb block array, slug unique implied by .single())
```

## 5. Component / module map

| Module | Role |
|---|---|
| `lib/supabase/server.ts` | Cookie-bound server client (Server Components, Route future) |
| `lib/supabase/client.ts` | Browser client (all admin writes today) |
| `middleware.ts` | `/admin/*` gate + login redirect with `?next=` return path |
| `app/page.tsx` exports `Footer` | ⚠ illegal extra page export; shared by journal routes via import |
| `app/globals.css` | Entire design system — 18 numbered sections, homepage/article/mobile/admin |
| `journal/*.html` | Static design mockups (reference only, not routed) |
| `fonts/Calluna-Regular.otf` | Loaded via next/font/local but unused by CSS |

## 6. Content model (current, to be migrated)

```jsonc
// articles.content = array of blocks
{ "type": "paragraph"|"heading"|"quote", "text": "…with *i* and [links](url)" }
{ "type": "list", "style": "unordered"|"ordered", "items": ["…"] }
{ "type": "link", "text": "...", "url": "https://…" }          // standalone CTA-ish link
{ "type": "image", "mediaId": "uuid", "alt": "", "caption": "", "credit": "" }
```
Inline formatting parsed ad-hoc at render: `[t](u)` and `*i*` in paragraphs;
`**b**`, `*i*`, links in headings/quotes — inconsistent (see TECH_DEBT TD-05).

## 7. Infrastructure decisions in force

| Decision | Rationale |
|---|---|
| Vercel hosting | ISR, @vercel/og, zero-ops; hobby tier free |
| Supabase single-BaaS | Auth+DB+Storage under one free tier; SSR cookie pattern official |
| No API routes yet | Client-direct writes work under RLS for solo admin; API routes arrive with newsletter (Phase 6) and any server-secret needs |
| Fully dynamic rendering | Correctness over speed pre-launch; replaced by ISR in Phase 5 |
| ₹0 constraint | See DECISIONS.md D-09 — governs every dependency choice |

## 8. Security model as built

- Publishable (anon) key in browser is by design; **safety depends entirely on
  Supabase RLS policies which are NOT visible/versioned in this repo.**
- Service-role key: never present in code ✅ (will be required server-side only, Phase 6).
- Admin gate authenticates but does not authorize (no role distinction) — TD-02.
