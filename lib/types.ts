/*
 * Shared type definitions for MAITREYA.
 *
 * These are the canonical shapes for database entities as fetched
 * from Supabase. Different pages SELECT different columns, but the
 * TypeScript type covers the full possible shape — runtime data is
 * partial by construction (Supabase returns only requested columns).
 *
 * Domain-specific types (Tiptap nodes, StoryQuery, StoryResult)
 * stay in their respective lib modules.
 */

// ===========================================================
// DATABASE ENTITIES
// ===========================================================

/** Full article row as stored in Supabase. */
export type Article = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  content?: unknown;
  status: string;
  published_at: string | null;
  author_id: string | null;
  category_id: string | null;
  cover_image_id: string | null;
  featured: boolean;
  editorial_order: number;
  /** Migration 0002 — populated only when selected. */
  view_count?: number | null;
  /** Migration 0005 — scheduled publication time (draft until due). */
  publish_at?: string | null;
  /** Migration 0007 — SERP description (not shown on article). */
  meta_description?: string | null;
  /** Migration 0007 — public correction note. */
  corrected_note?: string | null;
  /** Migration 0007 — last material update. */
  updated_at?: string | null;
  /** Migration 0008 — essay, reportage, interview, etc. */
  format?: string | null;
  /** Migration 0023 — social-card headline override; null inherits the article title. */
  og_title?: string | null;
  /** Migration 0023 — social-card standfirst override; null inherits the subtitle. */
  og_description?: string | null;
  /** Migration 0023 — social-card image; null inherits the cover. */
  og_image_id?: string | null;
  /** Migration 0023 — focal point of the social image, 0–100 (%). */
  og_image_x?: number | null;
  /** Migration 0023 — focal point of the social image, 0–100 (%). */
  og_image_y?: number | null;
  /** Migration 0023 — left | center | right. */
  og_text_align?: string | null;
  /**
   * Migration 0023 — bumped by trigger whenever anything that affects the
   * card changes. Drives the `?v=` cache-buster on the og:image URL.
   */
  og_updated_at?: string | null;
};

/** Author record. */
export type Author = {
  id: string;
  name: string;
  bio: string | null;
  /** Migration 0022 — short blurb for the article rail; full bio stays on the author page. */
  short_bio?: string | null;
  avatar_url: string | null;
  slug?: string | null;
};

/** Category / section record. */
export type Category = {
  id: string;
  name: string;
  slug: string;
};

/** Media asset record (images uploaded via the media library). */
export type Media = {
  id: string;
  filename: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
  credit: string | null;
};

// ===========================================================
// HYDRATED / VIEW TYPES
// ===========================================================

/** Article enriched with resolved author, category, and cover image data. */
export type ArticleWithData = Article & {
  authorName: string;
  authorSlug: string;
  categoryName: string;
  coverImageUrl: string | null;
  coverImageAlt: string;
};

/** Admin dashboard row — article + hydrated metadata. */
export type DashboardRow = Article & {
  authorName: string;
  categoryName: string | null;
  coverUrl: string | null;
};

/** Story card — minimal shape passed to StoryGrid. */
export type StoryCard = {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  published_at: string | null;
  coverImageUrl: string | null;
  authorName?: string | null;
  authorSlug?: string | null;
  categoryName?: string | null;
  featured?: boolean;
  editorialOrder?: number;
};

/** Dropdown option (authors, categories). */
export type Option = {
  id: string;
  name: string;
  slug?: string;
};
