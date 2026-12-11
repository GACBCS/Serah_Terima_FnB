import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import {
  DEFAULT_LOCALE,
  dictionaries,
  LOCALES,
  type Dict,
  type Locale,
} from "./dictionaries";

export const LOCALE_COOKIE = "lang";

export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return LOCALES.includes(value as Locale) ? (value as Locale) : DEFAULT_LOCALE;
});

export async function getDict(): Promise<{ locale: Locale; t: Dict }> {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
