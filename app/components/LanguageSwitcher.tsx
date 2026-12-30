"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LANG_COOKIE,
  LANG_QUERY_PARAM,
  LOCALES,
  LOCALE_META,
  type Locale,
} from "../../lib/i18n/config";
import { useLocale } from "./LocaleProvider";

function setLanguageCookie(locale: Locale) {
  document.cookie = `${LANG_COOKIE}=${encodeURIComponent(
    locale
  )}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

export function LanguageSwitcher() {
  const { locale, tr } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function selectLocale(next: Locale) {
    setOpen(false);
    setLanguageCookie(next);
    document.documentElement.lang = next;

    if (searchParams.has(LANG_QUERY_PARAM)) {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete(LANG_QUERY_PARAM);
      const qs = nextParams.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      router.replace(target, { scroll: false });
    }
    router.refresh();
  }

  const current = LOCALE_META[locale];

  return (
    <div className="lang-switcher" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="lang-switcher-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${tr("header.switchLanguage")}: ${current.label}`}
        title={tr("header.switchLanguage")}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="lang-switcher-code" lang={current.htmlLang}>
          {current.shortLabel}
        </span>
        <svg
          className="lang-switcher-chevron"
          viewBox="0 0 12 12"
          width="10"
          height="10"
          aria-hidden="true"
        >
          <path
            d="M2.5 4.5 6 8l3.5-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          className="lang-switcher-menu"
          role="listbox"
          aria-label={tr("header.languageLabel")}
        >
          {LOCALES.map((code) => {
            const meta = LOCALE_META[code];
            const active = code === locale;
            return (
              <li key={code} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`lang-switcher-option${active ? " is-active" : ""}`}
                  lang={meta.htmlLang}
                  onClick={() => selectLocale(code)}
                >
                  <span>{meta.label}</span>
                  {code !== "en" && (
                    <span className="lang-switcher-sub" lang="en">
                      {meta.englishName}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
