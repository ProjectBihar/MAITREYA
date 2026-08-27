import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "@vercel/og";
import { createPublicClient } from "../../../../lib/supabase/public";
import { formatArticleLabel } from "../../../../lib/article-format";

export const alt = "MAITREYA";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createPublicClient();

  const mackinac = await readFile(
    join(process.cwd(), "fonts/P22Mackinac-Book.ttf")
  );

  const { data: article } = await supabase
    .from("articles")
    .select("title, format, category_id")
    .eq("slug", params.slug)
    .eq("status", "published")
    .single();

  const title = article?.title ?? "MAITREYA";
  const formatLabel = formatArticleLabel(article?.format);

  let sectionName = "";
  if (article?.category_id) {
    const { data: category } = await supabase
      .from("categories")
      .select("name")
      .eq("id", article.category_id)
      .single();
    sectionName = category?.name ?? "";
  }

  const kicker = sectionName
    ? `${formatLabel.toUpperCase()} · ${sectionName.toUpperCase()}`
    : formatLabel.toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#ffffff",
          padding: "56px 64px",
          fontFamily: "Mackinac",
          color: "#151515",
        }}
      >
        <div
          style={{
            fontSize: 32,
            letterSpacing: "-0.04em",
            marginBottom: 48,
            fontWeight: 500,
          }}
        >
          MAITREYA
        </div>

        <div
          style={{
            fontSize: 16,
            letterSpacing: "0.12em",
            color: "#575757",
            marginBottom: 20,
          }}
        >
          {kicker}
        </div>

        <div
          style={{
            fontSize: 56,
            lineHeight: 1.08,
            fontWeight: 500,
            maxWidth: 1000,
          }}
        >
          {title}
        </div>

        <div
          style={{
            marginTop: "auto",
            fontSize: 14,
            color: "#575757",
          }}
        >
          Ideas, evidence, and stories for Bihar&apos;s next chapter.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Mackinac",
          data: mackinac,
          weight: 500,
          style: "normal",
        },
      ],
    }
  );
}
