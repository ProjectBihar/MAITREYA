import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const calluna = localFont({
  src: "../fonts/Calluna-Regular.otf",
  variable: "--font-calluna",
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
      <body className={calluna.className}>{children}</body>
    </html>
  );
}