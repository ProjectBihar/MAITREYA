import type { Metadata } from "next";
import localFont from "next/font/local";
import { BASE_URL, SITE_NAME } from "../lib/site";
import SkipLink from "./components/SkipLink";
import PlausibleAnalytics from "./components/PlausibleAnalytics";
import { ThemeProvider } from "./components/ThemeProvider";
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

export const metadata: Metadata = {  metadataBase: new URL(BASE_URL),
  title: SITE_NAME,
  description: "Ideas, evidence, and stories for Bihar's next chapter.",
  openGraph: {
    title: SITE_NAME,
    description: "Ideas, evidence, and stories for Bihar's next chapter.",
    type: "website",
    siteName: SITE_NAME,
    url: BASE_URL,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: "Ideas, evidence, and stories for Bihar's next chapter.",
    images: ["/opengraph-image"],
  },
};

const THEME_BOOTSTRAP =
  'try{var t=localStorage.getItem("maitreya-theme");document.documentElement.dataset.theme=t==="dark"?"dark":"light";document.documentElement.style.colorScheme=document.documentElement.dataset.theme}catch(e){document.documentElement.dataset.theme="light"}';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${calluna.variable} ${mackinac.variable}`}
    >
      <body className={calluna.className}>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <ThemeProvider>
          <SkipLink />
          <PlausibleAnalytics />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
