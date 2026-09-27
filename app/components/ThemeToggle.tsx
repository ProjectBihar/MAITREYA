"use client";
import { useTheme } from "./ThemeProvider";
function MoonIcon(){ return (
  <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7.5 7.5 0 1 0 20 14.5Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>);}
function SunIcon(){ return (
  <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>);}

export function ThemeToggle(){
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" className="theme-switch"
      aria-pressed={theme === "dark"} aria-label="Dark mode"
      data-theme={theme} onClick={toggleTheme}>
      <span className="switch-knob" aria-hidden="true" />
      <span className="switch-glyph" aria-hidden="true">
        {theme === "dark" ? <SunIcon/> : <MoonIcon/>}
      </span>
    </button>
  );
}
