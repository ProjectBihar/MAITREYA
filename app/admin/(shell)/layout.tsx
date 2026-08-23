import Link from "next/link";
import type { ReactNode } from "react";
import SignOutButton from "../SignOutButton";
import ToastHost from "../components/Toasts";
import CommandPalette from "../components/CommandPalette";

export default function AdminShellLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="pj-shell">
      <ToastHost />
      <CommandPalette />

      <aside className="pj-sidebar">
        <Link href="/admin" className="pj-sidebar-brand">
          Project Bihar
          <small>Journal · H-panel</small>
        </Link>

        <nav className="pj-sidebar-nav" aria-label="Admin">
          <Link href="/admin">
            <span aria-hidden="true">▤</span> Dashboard
          </Link>

          <Link href="/admin/new">
            <span aria-hidden="true">✎</span> New article
          </Link>

          <Link href="/admin/media">
            <span aria-hidden="true">▦</span> Media
          </Link>

          <Link href="/admin/authors">
            <span aria-hidden="true">✒</span> Authors
          </Link>

          <Link href="/admin/sections">
            <span aria-hidden="true">§</span> Sections
          </Link>
        </nav>

        <div className="pj-sidebar-foot">
          <SignOutButton />
        </div>
      </aside>

      <main className="pj-shell-main">{children}</main>
    </div>
  );
}
