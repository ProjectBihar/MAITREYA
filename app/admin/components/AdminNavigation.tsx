"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Articles" },
  { href: "/admin/new", label: "New article" },
  { href: "/admin/homepage", label: "Homepage" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/authors", label: "Authors" },
  { href: "/admin/sections", label: "Sections" },
];

export default function AdminNavigation() {
  const pathname = usePathname();
  return (
    <nav className="pj-sidebar-nav" aria-label="Editorial navigation">
      {items.map(({ href, label }) => {
        const active = href === "/admin"
          ? pathname === "/admin" || pathname.startsWith("/admin/edit/")
          : pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
