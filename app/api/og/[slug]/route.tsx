import { ImageResponse } from "next/og";
import { createPublicClient } from "../../../../lib/supabase/public";
import { formatArticleLabel } from "../../../../lib/article-format";

export const runtime = "edge";

function TitleCard({
  title,
  kicker,
}: {
  title: string;
  kicker: string;
}) {
  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#ffffff",
        padding: "56px 64px",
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
  );
}

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const supabase = createPublicClient();

  const { data: article } = await supabase
    .from("articles")
    .select("title, format, category_id, cover_image_id")
    .eq("slug", params.slug)
    .eq("status", "published")
    .single();

  const title = (article?.title as string | undefined) ?? "MAITREYA";
  const formatLabel = formatArticleLabel(article?.format as string | null);

  let sectionName = "";
  const categoryId = article?.category_id as string | null | undefined;
  if (categoryId) {
    const { data: category } = await supabase
      .from("categories")
      .select("name")
      .eq("id", categoryId)
      .single();
    sectionName = (category?.name as string | undefined) ?? "";
  }

  const kicker = sectionName
    ? `${formatLabel.toUpperCase()} - ${sectionName.toUpperCase()}`
    : formatLabel.toUpperCase();

  const coverImageId = article?.cover_image_id as string | null | undefined;
  if (coverImageId) {
    const { data: media } = await supabase
      .from("media")
      .select("storage_path")
      .eq("id", coverImageId)
      .single();
    const storagePath = media?.storage_path as string | undefined;
    if (storagePath) {
      const { data: publicUrlData } = supabase.storage
        .from("article-images")
        .getPublicUrl(storagePath);
      const coverUrl = publicUrlData.publicUrl;
      if (coverUrl) {
        return new ImageResponse(
          (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt=""
              width={1200}
              height={630}
              style={{ objectFit: "cover", width: "100%", height: "100%" }}
            />
          ),
          { width: 1200, height: 630 }
        );
      }
    }
  }

  return new ImageResponse(<TitleCard title={title} kicker={kicker} />, {
    width: 1200,
    height: 630,
  });
}
