import Link from "next/link";
import type { ReactNode } from "react";
import SignOutButton from "../SignOutButton";
import ToastHost from "../components/Toasts";
import CommandPalette from "../components/CommandPalette";
import AdminNavigation from "../components/AdminNavigation";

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
          MAITREYA
          <small>Editorial</small>
        </Link>

        <AdminNavigation />

        <div className="pj-sidebar-foot">
          <SignOutButton />
        </div>
      </aside>

      <main className="pj-shell-main">{children}</main>
    </div>
  );
}
