"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  {
    label: "Editorial",
    items: [
      { href: "/admin", label: "Articles" },
      { href: "/admin/new", label: "New article" },
      { href: "/admin/homepage", label: "Homepage" },
    ],
  },
  {
    label: "Library",
    items: [
      { href: "/admin/media", label: "Media" },
      { href: "/admin/authors", label: "Authors" },
      { href: "/admin/sections", label: "Sections" },
    ],
  },
];

export default function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav className="pj-sidebar-nav" aria-label="Editorial navigation">
      {groups.map((group) => (
        <div className="pj-nav-group" key={group.label}>
          <p className="pj-nav-label">{group.label}</p>
          {group.items.map(({ href, label }) => {
            const active = href === "/admin"
              ? pathname === "/admin" || pathname.startsWith("/admin/edit/")
              : pathname === href || pathname.startsWith(`${href}/`);

            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                <span className="pj-nav-item-label">{label}</span>
                <span aria-hidden="true" className="pj-nav-item-mark">{active ? "—" : "↗"}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
