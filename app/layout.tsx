import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

/*
 * Self-hosted editorial type (OFL-licensed, DECISIONS.md D-06/D-08).
 * Newsreader: screen-native serif with optical sizing — display at
 * large sizes, comfortable in text. Tiro Devanagari Hindi is reserved
 * for the future Hindi edition (D-08) and loaded only where needed.
 */

const newsreader = localFont({
  src: [
    {
      path: "../fonts/newsreader/Newsreader-Variable.ttf",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "../fonts/newsreader/Newsreader-Italic-Variable.ttf",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--font-newsreader",
  display: "swap",
});

const tiroDevanagari = localFont({
  src: [
    {
      path: "../fonts/tiro/TiroDevanagariHindi-Regular.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-tiro-devanagari",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Project Bihar — Journal",
  description: "Ideas, evidence, and stories for Bihar's next chapter.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${newsreader.variable} ${tiroDevanagari.variable}`}
      >
        {children}
      </body>
    </html>
  );
}
