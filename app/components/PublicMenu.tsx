"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Section = { id: string; name: string; slug: string };

export default function PublicMenu({ sections }: { sections: Section[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="pj-menu" ref={rootRef}>
      <button
        type="button"
        className="menu-button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="site-menu-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <i />
        <i />
        <i />
      </button>

      {open && (
        <nav
          id="site-menu-panel"
          className="pj-menu-panel"
          aria-label="Site"
        >
          <p className="pj-menu-label">Sections</p>

          {sections.map((section) => (
            <Link
              key={section.id}
              href={`/journal/category/${section.slug}`}
              onClick={() => setOpen(false)}
            >
              {section.name}
            </Link>
          ))}

          <hr />

          <Link href="/journal" onClick={() => setOpen(false)}>
            Archive
          </Link>
          <Link href="/search" onClick={() => setOpen(false)}>
            Search
          </Link>
          <Link href="/about" onClick={() => setOpen(false)}>
            About
          </Link>
          <Link href="/contact" onClick={() => setOpen(false)}>
            Contact
          </Link>
        </nav>
      )}
    </div>
  );
}
