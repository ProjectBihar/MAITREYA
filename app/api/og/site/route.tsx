import { ImageResponse } from "next/og";

/*
 * The house share card, as an explicit route rather than the
 * `opengraph-image.tsx` file convention.
 *
 * The file convention makes Next inject its own `og:image` with a
 * cache-busting `?hash` query on every page that inherits the root layout,
 * which then disagrees with the explicit `twitter:image` we set. Serving the
 * card from a route we name ourselves keeps a single deterministic URL, so
 * `og:image` and `twitter:image` are byte-identical everywhere — the same
 * convention the per-article cards use (/api/og/[slug]).
 */

export const runtime = "edge";

const size = { width: 1200, height: 630 };

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "62px 68px",
          background: "#fff",
          color: "#151515",
        }}
      >
        <div style={{ fontSize: 32, letterSpacing: "-0.04em" }}>MAITREYA</div>
        <div
          style={{
            maxWidth: 920,
            fontSize: 68,
            lineHeight: 1.05,
            letterSpacing: "-0.035em",
          }}
        >
          Ideas, evidence, and stories for Bihar&apos;s next chapter.
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            fontSize: 16,
            color: "#575757",
          }}
        >
          <span>A long-form journal</span>
          <span>maitreya.projectbihar.org</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
