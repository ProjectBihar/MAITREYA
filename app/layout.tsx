import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Bihar — Journal",
  description: "Ideas, evidence, and stories for Bihar's next chapter.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
