import { createPublicClient } from "../../lib/supabase/public";
import { fetchRssArticles } from "../../lib/discovery";
import { escapeXml } from "../../lib/seo";
import { BASE_URL, SITE_NAME } from "../../lib/site";

export const revalidate = 3600;

function rssDate(value: string | null): string {
  if (!value) return new Date().toUTCString();

  return new Date(value).toUTCString();
}

export async function GET() {
  const supabase = createPublicClient();
  const articles = await fetchRssArticles(supabase);

  const items = articles
    .map((article) => {
      const link = `${BASE_URL}/journal/${article.slug}`;
      const description =
        article.subtitle ??
        `Essays and reporting from ${SITE_NAME}.`;

      return `
    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(description)}</description>
      <author>${escapeXml(article.authorName)}</author>
      <pubDate>${rssDate(article.published_at)}</pubDate>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(BASE_URL)}</link>
    <description>${escapeXml(
      "Ideas, evidence, and stories for Bihar's next chapter."
    )}</description>
    <language>en</language>
    <atom:link href="${escapeXml(`${BASE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
