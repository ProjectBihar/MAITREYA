const configuredSupabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return "";
  }
})();

const supabaseImageHost =
  configuredSupabaseHost || "jlfokthgpiwgtwuqdfmr.supabase.co";

/**
 * Build-time environment preflight.
 *
 * These values are read while prerendering, so a missing or blank one cannot be
 * recovered at runtime. Without this check the build instead dies deep in static
 * generation with a wall of unrelated errors ("supabaseKey is required",
 * "Your project's URL and Key are required to create a Supabase client!") that
 * hides which variable is actually at fault. This reports all of them, once,
 * with the exact dashboard location to fix.
 */
const REQUIRED_BUILD_ENV = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
];

function assertBuildEnv(phase) {
  if (phase !== "phase-production-build") return;

  const problems = REQUIRED_BUILD_ENV.flatMap((name) => {
    const value = process.env[name];
    if (value === undefined) return [`  - ${name}: not set`];
    if (value.trim() === "") {
      return [`  - ${name}: set but empty / only whitespace`];
    }
    return [];
  });

  if (problems.length > 0) {
    throw new Error(
      "MAITREYA build preflight failed. Missing or blank environment " +
        `variables:\n${problems.join("\n")}\n\n` +
        'Fix: Vercel -> project "maitreya" -> Settings -> Environment Variables. ' +
        "Set each variable for BOTH Production and Preview, then redeploy.\n" +
        "Local dev: copy .env.example to .env.local."
    );
  }
}

export default function nextConfig(phase) {
  assertBuildEnv(phase);

  /** @type {import('next').NextConfig} */
  return {
    // Keep the local preview's generated files separate from production builds.
    distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
    images: {
      formats: ["image/avif", "image/webp"],
      remotePatterns: [
        {
          protocol: "https",
          hostname: supabaseImageHost,
          pathname: "/storage/v1/object/public/**",
        },
      ],
    },
    experimental: {
      staleTimes: {
        dynamic: 30,
        static: 180,
      },
    },
    async headers() {
      return [
        {
          source: "/(.*)",
          headers: [
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "X-Frame-Options", value: "DENY" },
            {
              key: "Referrer-Policy",
              value: "strict-origin-when-cross-origin",
            },
            {
              key: "Permissions-Policy",
              value: "camera=(), microphone=(), geolocation=()",
            },
          ],
        },
      ];
    },
    async redirects() {
      return [
        {
          // The house card moved to an explicit route (see lib/seo.ts SITE_CARD).
          // Keep previously-cached/linked URLs working.
          source: "/opengraph-image",
          destination: "/api/og/site",
          permanent: true,
        },
        {
          source: "/:path*",
          has: [
            {
              type: "host",
              value: "pb-maitreya.vercel.app",
            },
          ],
          destination: "https://maitreya.projectbihar.org/:path*",
          permanent: true,
        },
        {
          source: "/:path*",
          has: [
            {
              type: "host",
              value: "maitreyamag.vercel.app",
            },
          ],
          destination: "https://maitreya.projectbihar.org/:path*",
          permanent: true,
        },
      ];
    },
  };
}
