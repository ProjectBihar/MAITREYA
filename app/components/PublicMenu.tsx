"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";

type Section = { id: string; name: string; slug: string };

type MenuPhase = "closed" | "entering" | "open" | "leaving";

const MOTION_MS = 420;
const AUX_LINKS = [
  { href: "/journal", label: "Archive" },
  { href: "/search", label: "Search" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export default function PublicMenu({ sections }: { sections: Section[] }) {
  const [phase, setPhase] = useState<MenuPhase>("closed");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hasOpenedRef = useRef(false);

  const isMounted = phase !== "closed";
  const isVisible = phase === "open";
  const isOpen = phase === "open" || phase === "entering";

  const closeMenu = useCallback(() => {
    if (phase === "open" || phase === "entering") {
      setPhase("leaving");
    }
  }, [phase]);

  const openMenu = useCallback(() => {
    if (phase === "closed") {
      hasOpenedRef.current = true;
      setPhase("entering");
    }
  }, [phase]);

  const toggleMenu = useCallback(() => {
    if (phase === "closed") {
      openMenu();
    } else {
      closeMenu();
    }
  }, [phase, openMenu, closeMenu]);

  useEffect(() => {
    if (phase !== "entering") return;

    // A fixed navigation should always begin at its editorial opening, even
    // when it is opened from deep within a long article or archive page.
    if (panelRef.current) panelRef.current.scrollTop = 0;

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setPhase("open"));
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "leaving") return;

    const timer = window.setTimeout(() => setPhase("closed"), MOTION_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }

      if (event.key === "Tab") {
        const focusable = Array.from(
          panelRef.current?.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ) ?? []
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeMenu]);

  useEffect(() => {
    if (phase !== "open") return;

    const firstLink = panelRef.current?.querySelector("a");
    firstLink?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (phase !== "closed") return;

    if (hasOpenedRef.current) {
      buttonRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  return (
    <div className={`pj-menu${isOpen ? " is-open" : ""}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="menu-button"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
        aria-controls="site-menu-panel"
        aria-haspopup="dialog"
        onClick={toggleMenu}
      >
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </button>

      {isMounted && (
        <nav
          ref={panelRef}
          id="site-menu-panel"
          className={`pj-menu-panel${isVisible ? " is-visible" : ""}`}
          aria-label="Site"
          aria-modal="true"
          role="dialog"
        >
          <div className="pj-menu-inner">
            <div className="pj-menu-columns">
              <section className="pj-menu-column" aria-labelledby="menu-sections-label">
                <p className="pj-menu-label" id="menu-sections-label">Sections</p>

                {sections.map((section, index) => (
                  <Link
                    key={section.id}
                    className="pj-menu-section-link"
                    href={`/journal/category/${section.slug}`}
                    style={
                      { "--menu-item-index": index } as CSSProperties
                    }
                    onClick={closeMenu}
                  >
                    {section.name}
                  </Link>
                ))}
              </section>

              <section className="pj-menu-column" aria-labelledby="menu-site-label">
                <p className="pj-menu-label" id="menu-site-label">The Journal</p>

                {AUX_LINKS.map((link, index) => (
                  <Link
                    key={link.href}
                    className="pj-menu-aux-link"
                    href={link.href}
                    style={
                      { "--menu-aux-index": index } as CSSProperties
                    }
                    onClick={closeMenu}
                  >
                    {link.label}
                  </Link>
                ))}
              </section>
            </div>

          </div>
        </nav>
      )}
    </div>
  );
}
