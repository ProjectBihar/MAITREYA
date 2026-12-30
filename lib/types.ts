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

import type { Locale } from "./i18n/config";

// ===========================================================
// DATABASE ENTITIES
// ===========================================================

export type RightsStatus = "public_domain" | "permission_received";

export type TranslationCredit = {
  originalTitle: string | null;
  originalAuthor: string | null;
  sourceUrl: string | null;
  translator: string | null;
  rightsStatus: RightsStatus | null;
};

/** Per-language version row in public.article_translations (migration 0024). */
export type ArticleTranslation = {
  id: string;
  article_id: string;
  locale: Locale;
  title: string;
  summary: string | null;
  body: unknown;
  pull_quotes: string[] | null;
  image_caption: string | null;
  meta_description: string | null;
  corrected_note: string | null;
  original_title: string | null;
  original_author: string | null;
  source_url: string | null;
  translator: string | null;
  rights_status: RightsStatus | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at?: string;
  updated_at?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_updated_at?: string | null;
};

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
  /** Resolved translation metadata (migration 0024). */
  translationLocale?: Locale;
  requestedLocale?: Locale;
  isFallbackEnglish?: boolean;
  pullQuotes?: string[];
  imageCaption?: string | null;
  translationCredit?: TranslationCredit | null;
};

/** Author record. */
export type Author = {
  id: string;
  name: string;
  bio: string | null;
  /** Migration 0022 — short blurb for the article rail; full bio stays on the author page. */
  short_bio?: string | null;
  /** Migration 0024 — localized author bios. */
  bio_mai?: string | null;
  bio_bho?: string | null;
  bio_mag?: string | null;
  short_bio_mai?: string | null;
  short_bio_bho?: string | null;
  short_bio_mag?: string | null;
  avatar_url: string | null;
  slug?: string | null;
};

/** Category / section record. */
export type Category = {
  id: string;
  name: string;
  slug: string;
  /** Migration 0024 — localized section names. */
  name_mai?: string | null;
  name_bho?: string | null;
  name_mag?: string | null;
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
  translationStatuses?: Partial<Record<Locale, "draft" | "published">>;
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
  contentLocale?: Locale;
  isFallbackEnglish?: boolean;
};

/** Dropdown option (authors, categories). */
export type Option = {
  id: string;
  name: string;
  slug?: string;
};
