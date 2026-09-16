import type { Metadata } from "next";
import localFont from "next/font/local";
import { BASE_URL, SITE_NAME } from "../lib/site";
import SkipLink from "./components/SkipLink";
import PlausibleAnalytics from "./components/PlausibleAnalytics";
import "./globals.css";

/*
 * Founder pairing (D-17 / craft Phase A):
 *  - Headlines: P22 Mackinac Book, registered as weight 500
 *  - Body: Calluna Regular
 * Both self-hosted via next/font (no render-blocking CDN).
 */

const calluna = localFont({
  src: "../fonts/Calluna-Regular.woff2",
  variable: "--font-calluna",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

const mackinac = localFont({
  src: "../fonts/P22Mackinac-Book.woff2",
  weight: "500",
  variable: "--font-mackinac",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: SITE_NAME,
  description: "Ideas, evidence, and stories for Bihar's next chapter.",
  openGraph: {
    title: SITE_NAME,
    description: "Ideas, evidence, and stories for Bihar's next chapter.",
    type: "website",
    siteName: SITE_NAME,
    url: BASE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: "Ideas, evidence, and stories for Bihar's next chapter.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${calluna.variable} ${mackinac.variable}`}
    >
      <body className={calluna.className}>
        <SkipLink />
        <PlausibleAnalytics />
        {children}
      </body>
    </html>
  );
}
