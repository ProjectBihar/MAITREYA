"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { t, type Locale, type MessageKey } from "../../lib/i18n";

type LocaleContextValue = {
  locale: Locale;
  tr: (key: MessageKey, vars?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      tr: (key, vars) => t(locale, key, vars),
    }),
    [locale]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: "en",
      tr: (key, vars) => t("en", key, vars),
    };
  }
  return ctx;
}
