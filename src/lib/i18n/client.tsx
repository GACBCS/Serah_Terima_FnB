"use client";

import { createContext, use, type ReactNode } from "react";
import { dictionaries, type Dict, type Locale } from "./dictionaries";

const I18nContext = createContext<Locale>("id");

export function I18nProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return <I18nContext value={locale}>{children}</I18nContext>;
}

export function useI18n(): { locale: Locale; t: Dict } {
  const locale = use(I18nContext);
  return { locale, t: dictionaries[locale] };
}
