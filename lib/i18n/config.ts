export const LOCALES = ["en", "mai", "bho", "mag"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LANG_COOKIE = "maitreya-lang";
export const LANG_HEADER = "x-maitreya-lang";
export const LANG_QUERY_PARAM = "lang";

export type LocaleMeta = {
  code: Locale;
  label: string;
  englishName: string;
  shortLabel: string;
  devanagari: boolean;
  htmlLang: Locale;
};

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: {
    code: "en",
    label: "English",
    englishName: "English",
    shortLabel: "EN",
    devanagari: false,
    htmlLang: "en",
  },
  mai: {
    code: "mai",
    label: "मैथिली",
    englishName: "Maithili",
    shortLabel: "मै",
    devanagari: true,
    htmlLang: "mai",
  },
  bho: {
    code: "bho",
    label: "भोजपुरी",
    englishName: "Bhojpuri",
    shortLabel: "भो",
    devanagari: true,
    htmlLang: "bho",
  },
  mag: {
    code: "mag",
    label: "मगही",
    englishName: "Magahi",
    shortLabel: "मग",
    devanagari: true,
    htmlLang: "mag",
  },
};

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" &&
    (LOCALES as readonly string[]).includes(value)
  );
}

export function normalizeLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function isDevanagariLocale(locale: Locale): boolean {
  return LOCALE_META[locale].devanagari;
}

/**
 * Append ?lang=xx to a URL string so shared links preserve the reader's language.
 * Always keeps existing query params and hash fragments intact.
 */
export function appendLangParam(url: string, locale: Locale): string {
  try {
    const isAbsolute = /^https?:\/\//i.test(url);
    const parsed = new URL(url, "https://maitreya.projectbihar.org");
    parsed.searchParams.set(LANG_QUERY_PARAM, locale);
    if (isAbsolute) return parsed.toString();
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}${LANG_QUERY_PARAM}=${encodeURIComponent(locale)}`;
  }
}
