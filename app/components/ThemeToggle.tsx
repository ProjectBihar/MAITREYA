"use client";
import { useTheme } from "./ThemeProvider";
import { useLocale } from "./LocaleProvider";

export function ThemeToggle(){
  const { theme, toggleTheme } = useTheme();
  const { tr } = useLocale();
  const label = tr("header.toggleTheme");
  return (
    <button type="button" className="theme-toggle"
      aria-pressed={theme === "dark"} aria-label={label} title={label}
      data-theme={theme} onClick={toggleTheme}>
      <span className="theme-icon-wrap" aria-hidden="true">
        <svg className="theme-icon-sun" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2.5v2M12 19.5v2M4.28 4.28l1.42 1.42M18.3 18.3l1.42 1.42M2.5 12h2M19.5 12h2M4.28 19.72l1.42-1.42M18.3 5.7l1.42-1.42"></path>
        </svg>
        <svg className="theme-icon-moon" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"></path>
        </svg>
      </span>
    </button>
  );
}
