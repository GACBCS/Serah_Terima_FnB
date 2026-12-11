import type { Locale } from "./i18n/dictionaries";

/** Semua waktu ditampilkan dan dihitung dalam WIB. */
export const TIME_ZONE = "Asia/Jakarta";
export const TZ_OFFSET = "+07:00";

const intlLocale = (locale: Locale) => (locale === "id" ? "id-ID" : "en-GB");

export function formatDateTime(d: Date | string | null | undefined, locale: Locale) {
  if (!d) return "—";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

/** Untuk tanggal murni "YYYY-MM-DD" (mis. tanggal tutup harian). */
export function formatDate(d: string | null | undefined, locale: Locale) {
  if (!d) return "—";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${d}T00:00:00Z`));
}

export function formatQty(n: number | null | undefined, locale: Locale) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: 3,
  }).format(n);
}

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function todayWib(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Nilai untuk <input type="datetime-local"> dalam WIB. */
export function nowWibLocalInput(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** "2026-12-11T04:10" (WIB) -> Date */
export function parseWibLocalInput(value: string): Date {
  return new Date(`${value}:00${TZ_OFFSET}`);
}

/** Batas awal hari (WIB) untuk tanggal "YYYY-MM-DD". */
export function startOfDayWib(date: string): Date {
  return new Date(`${date}T00:00:00${TZ_OFFSET}`);
}

/** Batas awal hari berikutnya (WIB) untuk tanggal "YYYY-MM-DD". */
export function endOfDayWib(date: string): Date {
  const d = startOfDayWib(date);
  return new Date(d.getTime() + 24 * 60 * 60 * 1000);
}

export function isIsoDate(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
}
