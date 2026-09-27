import { ImageResponse } from "next/og";

export const alt = "MAITREYA — Ideas, evidence, and stories for Bihar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "edge";

export default async function OpenGraphImage() {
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
