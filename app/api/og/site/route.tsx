import { ImageResponse } from "next/og";
import { cardTitle } from "../../../../lib/seo";
import { SITE_NAME } from "../../../../lib/site";
import {
  OgCard,
  OG_HEIGHT,
  OG_WIDTH,
} from "../../../../lib/og-card";
import { ogFonts } from "../../../../lib/og-fonts";

export const runtime = "edge";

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
export async function GET() {
  return new ImageResponse(
    (
      <OgCard
        title={SITE_NAME}
        kicker="A long-form journal"
        deck="Ideas, evidence, and stories for Bihar's next chapter."
        pill={cardTitle("Ideas, evidence, and stories for Bihar")}
        variant="light"
      />
    ),
    { width: OG_WIDTH, height: OG_HEIGHT, fonts: ogFonts }
  );
}
