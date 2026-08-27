import type { Metadata } from "next";
import localFont from "next/font/local";
import { BASE_URL, SITE_NAME } from "../lib/site";
import SkipLink from "./components/SkipLink";
import PlausibleAnalytics from "./components/PlausibleAnalytics";
import "./globals.css";

/*
 * Founder pairing (D-17):
 *  - Headlines: P22 Mackinac via globals.css CDN import
 *  - Body text: Calluna via next/font/local
 *
 * Calluna is wired two ways:
 *  1. `variable: "--font-calluna"` — available to CSS if needed
 *  2. `className` on <body> — overrides `body { font-family: var(--body) }`
 *     via class specificity (0,1,0 > 0,0,1)
 */

const calluna = localFont({
  src: "../fonts/Calluna-Regular.otf",
  variable: "--font-calluna",
});

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: SITE_NAME,
  description: "Ideas, evidence, and stories for Bihar's next chapter.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={calluna.className}>
        <SkipLink />
        <PlausibleAnalytics />
        {children}
      </body>
    </html>
  );
}
