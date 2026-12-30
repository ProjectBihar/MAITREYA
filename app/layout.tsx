import type { Metadata } from "next";
import localFont from "next/font/local";
import { BASE_URL, SITE_NAME } from "../lib/site";
import { SITE_CARD } from "../lib/seo";
import { getRequestLocale } from "../lib/i18n/server";
import SkipLink from "./components/SkipLink";
import PlausibleAnalytics from "./components/PlausibleAnalytics";
import { ThemeProvider } from "./components/ThemeProvider";
import { LocaleProvider } from "./components/LocaleProvider";
import "./globals.css";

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

const notoDevanagari = localFont({
  src: "../fonts/NotoSerifDevanagari-devanagari.woff2",
  weight: "400 600",
  variable: "--font-noto-devanagari",
  display: "swap",
  fallback: ["Georgia", "serif"],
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
    images: [SITE_CARD],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: "Ideas, evidence, and stories for Bihar's next chapter.",
    images: [SITE_CARD.url],
  },
};

const THEME_BOOTSTRAP =
  'try{var t=localStorage.getItem("maitreya-theme");document.documentElement.dataset.theme=t==="dark"?"dark":"light";document.documentElement.style.colorScheme=document.documentElement.dataset.theme}catch(e){document.documentElement.dataset.theme="light"}';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = getRequestLocale();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${calluna.variable} ${mackinac.variable} ${notoDevanagari.variable}`}
    >
      <body className={calluna.className}>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <ThemeProvider>
          <LocaleProvider locale={locale}>
            <SkipLink />
            <PlausibleAnalytics />
            {children}
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
