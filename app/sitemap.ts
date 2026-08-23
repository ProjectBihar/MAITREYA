import type { MetadataRoute } from "next";

const BASE_URL = "https://projectbihar.in";

export default function sitemap(): MetadataRoute.Sitemap {
  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/journal`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/search`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  // Dynamic pages are generated at build time via ISR.
  // For now, return static pages only.
  // When ISR is added in Phase 5, article/category/author pages
  // will be dynamically generated here.

  return staticPages;
}
