import { en, type MessageKey, type UiMessages } from "./en";
import { mai } from "./mai";
import { bho } from "./bho";
import { mag } from "./mag";
import type { Locale } from "./config";

const DICTIONARIES: Record<Locale, Partial<UiMessages>> = {
  en,
  mai,
  bho,
  mag,
};

export function getMessages(locale: Locale): UiMessages {
  if (locale === "en") return en;
  const overrides = DICTIONARIES[locale];
  const merged: Record<string, string> = { ...en };
  for (const key of Object.keys(overrides) as MessageKey[]) {
    const value = overrides[key];
    if (typeof value === "string" && value.trim() !== "") {
      merged[key] = value;
    }
  }
  return merged as UiMessages;
}

export function t(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[locale];
  const raw =
    dict && typeof dict[key] === "string" && dict[key]!.trim() !== ""
      ? dict[key]!
      : en[key];

  if (!vars) return raw;

  return raw.replace(/\{(\w+)\}/g, (_match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name)
      ? String(vars[name])
      : `{${name}}`
  );
}

/**
 * Formats a date using the active language's month names from its UI string
 * file (falling back to English month names until filled).
 */
export function formatDate(
  value: string | null | undefined,
  locale: Locale,
  style: "long" | "short" = "long"
): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const day = date.getUTCDate();
  const monthIndex = date.getUTCMonth();
  const year = date.getUTCFullYear();
  const monthKey = `month.${style}.${monthIndex}` as MessageKey;
  const monthName = t(locale, monthKey);

  return `${day} ${monthName} ${year}`;
}

export function formatReadTime(minutes: number, locale: Locale): string {
  return t(locale, "article.minRead", { minutes });
}

export function formatArticleFormatLocalized(
  format: string | null | undefined,
  locale: Locale
): string {
  switch (format) {
    case "reportage":
      return t(locale, "format.reportage");
    case "interview":
      return t(locale, "format.interview");
    case "analysis":
      return t(locale, "format.analysis");
    case "review":
      return t(locale, "format.review");
    case "essay":
    default:
      return t(locale, "format.essay");
  }
}

/**
 * Picks a localized DB column (e.g. name_mai / bio_bho / short_bio_mag),
 * falling back to the base English column when empty or null.
 */
export function pickLocalizedField(
  record: Record<string, unknown> | null | undefined,
  baseField: string,
  locale: Locale
): string | null {
  if (!record) return null;
  if (locale !== "en") {
    const localizedKey = `${baseField}_${locale}`;
    const localizedValue = record[localizedKey];
    if (typeof localizedValue === "string" && localizedValue.trim() !== "") {
      return localizedValue.trim();
    }
  }
  const fallback = record[baseField];
  if (typeof fallback === "string" && fallback.trim() !== "") {
    return fallback.trim();
  }
  return null;
}

export {
  LOCALES,
  DEFAULT_LOCALE,
  LANG_COOKIE,
  LANG_HEADER,
  LANG_QUERY_PARAM,
  LOCALE_META,
  isLocale,
  normalizeLocale,
  isDevanagariLocale,
  appendLangParam,
} from "./config";
export type { Locale, LocaleMeta } from "./config";
export type { MessageKey, UiMessages } from "./en";
