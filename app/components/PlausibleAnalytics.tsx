import Script from "next/script";

/**
 * Optional privacy-friendly analytics (Phase 3).
 * Set NEXT_PUBLIC_PLAUSIBLE_DOMAIN on Vercel to enable.
 */
export default function PlausibleAnalytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();

  if (!domain) {
    return null;
  }

  return (
    <Script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.js"
      strategy="afterInteractive"
    />
  );
}
