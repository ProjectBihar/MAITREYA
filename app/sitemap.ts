import type { MetadataRoute } from "next";
import { createPublicClient } from "../lib/supabase/public";
import {
  fetchSitemapArticles,
  fetchSitemapAuthors,
  fetchSitemapCategories,
} from "../lib/discovery";
import { BASE_URL } from "../lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicClient();

  const [articles, categories, authors] = await Promise.all([
    fetchSitemapArticles(supabase),
    fetchSitemapCategories(supabase),
    fetchSitemapAuthors(supabase),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/journal`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/masthead`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/contact`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${BASE_URL}/ethics`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const articlePages: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${BASE_URL}/journal/${article.slug}`,
    lastModified: article.updated_at || article.published_at
      ? new Date(article.updated_at ?? article.published_at!)
      : undefined,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const sectionPages: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${BASE_URL}/journal/category/${category.slug}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const authorPages: MetadataRoute.Sitemap = authors.map((author) => ({
    url: `${BASE_URL}/authors/${author.slug}`,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...staticPages, ...articlePages, ...sectionPages, ...authorPages];
}
