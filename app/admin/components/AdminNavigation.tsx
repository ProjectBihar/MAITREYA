"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Articles", icon: "▤" },
  { href: "/admin/new", label: "New article", icon: "+" },
  { href: "/admin/homepage", label: "Homepage", icon: "◇" },
  { href: "/admin/media", label: "Media", icon: "◫" },
  { href: "/admin/authors", label: "Authors", icon: "○" },
  { href: "/admin/sections", label: "Sections", icon: "⌘" },
];

export default function AdminNavigation() {
  const pathname = usePathname();
  return <nav className="pj-sidebar-nav" aria-label="Editorial navigation">
    <p className="pj-nav-label">Workspace</p>
    {items.map(({ href, label, icon }) => {
      const active = href === "/admin" ? pathname === "/admin" || pathname.startsWith("/admin/edit/") : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}><span aria-hidden="true" className="pj-nav-icon">{icon}</span>{label}</Link>;
    })}
  </nav>;
}
