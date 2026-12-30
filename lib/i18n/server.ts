import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LANG_COOKIE,
  LANG_HEADER,
  isLocale,
  type Locale,
} from "./config";

function isDynamicServerUsageError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    (error as { digest?: unknown }).digest === "DYNAMIC_SERVER_USAGE"
  );
}

/**
 * Resolves the active reader locale for a server request.
 * Priority: middleware header (which already respects ?lang=xx -> cookie -> en)
 *           -> cookie -> 'en'.
 *
 * Always rethrows Next.js DYNAMIC_SERVER_USAGE so routes render dynamically
 * per reader language cookie instead of baking English HTML at build time.
 */
export function getRequestLocale(): Locale {
  try {
    const headerLocale = headers().get(LANG_HEADER);
    if (isLocale(headerLocale)) return headerLocale;
  } catch (error) {
    if (isDynamicServerUsageError(error)) throw error;
    // Called outside request scope (e.g. static param generation)
  }

  try {
    const cookieLocale = cookies().get(LANG_COOKIE)?.value;
    if (isLocale(cookieLocale)) return cookieLocale;
  } catch (error) {
    if (isDynamicServerUsageError(error)) throw error;
    // Called outside request scope
  }

  return DEFAULT_LOCALE;
}
