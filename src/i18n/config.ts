/**
 * The UI languages (messages/<locale>.json). User-entered content (product and seek text, names,
 * chats) is never translated.
 */
export const LOCALES = ["en", "zh", "es", "hi", "de", "fr", "ja", "ar", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
const DEFAULT_LOCALE: Locale = "en";

/** Languages written right to left: the page gets dir="rtl". */
export const RTL_LOCALES: readonly Locale[] = ["ar"];

/** The value for <html lang>: a BCP 47 tag browsers and screen readers understand. */
export function htmlLang(locale: Locale): string {
  return locale === "zh" ? "zh-CN" : locale === "pt" ? "pt-BR" : locale;
}

/** Remembers the chosen language for a year; read on the server so pages render in it (no flash). */
export const LOCALE_COOKIE = "seek_lang";

/** A supported locale for a language tag or saved cookie value ("ZH", "es-MX", "pt-BR"); English otherwise. */
export function toLocale(value: string | undefined | null): Locale {
  const base = value?.trim().toLowerCase().split(/[-_]/)[0];
  return (LOCALES as readonly string[]).includes(base ?? "") ? (base as Locale) : DEFAULT_LOCALE;
}

/** True when the tag names one of our languages (so "fr-CA" counts, "ko" does not). */
function supported(tag: string): Locale | undefined {
  const base = tag.split(/[-_]/)[0];
  return (LOCALES as readonly string[]).includes(base) ? (base as Locale) : undefined;
}

/**
 * First visit (no saved choice): pick the UI language from the browser's Accept-Language header, the
 * highest-ranked language we offer. Bilingual users keep their own order, so "en-IN,en;q=0.9,zh;q=0.8"
 * stays English and "hi-IN,en;q=0.7" gets Hindi.
 */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { tag, q: q ? Number(q.trim().slice(2)) || 0 : 1, index };
    })
    .filter((entry) => entry.tag && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of ranked) {
    const locale = supported(tag);
    if (locale) return locale;
  }
  return DEFAULT_LOCALE;
}
