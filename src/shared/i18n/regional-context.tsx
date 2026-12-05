"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { getApi } from "@/shared/api";
import {
  getExchangeRatesSnapshot,
  rateFromInr,
  setExchangeRates,
  subscribeExchangeRates,
} from "@/shared/lib/exchange-rates";
import { LOCALE_COOKIE, toLocale, type Locale } from "@/i18n/config";
import { browserLocationCurrency } from "@/shared/lib/location-currency";
import { ZH_CATEGORY_NAMES, ZH_COUNTRY_NAMES, ZH_UNIT_NAMES } from "@/i18n/zh-terms";

export type LanguageOption = {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
};

export type CurrencyOption = {
  code: string;
  name: string;
  symbol: string;
};

/** UI languages. Translations live in messages/en.json and messages/zh.json (next-intl). */
export const LANGUAGES: LanguageOption[] = [
  { code: "EN", name: "English", nativeName: "English", flag: "🇬🇧" },
  { code: "ZH", name: "Chinese (Simplified)", nativeName: "中文", flag: "🇨🇳" },
  { code: "ES", name: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { code: "HI", name: "Hindi", nativeName: "हिन्दी", flag: "🇮🇳" },
  { code: "DE", name: "German", nativeName: "Deutsch", flag: "🇩🇪" },
  { code: "FR", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "JA", name: "Japanese", nativeName: "日本語", flag: "🇯🇵" },
  { code: "AR", name: "Arabic", nativeName: "العربية", flag: "🇸🇦" },
  { code: "PT", name: "Portuguese", nativeName: "Português", flag: "🇧🇷" },
];

export const CURRENCIES: CurrencyOption[] = [
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "AED", name: "UAE Dirham", symbol: "AED " },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$" },
  { code: "AUD", name: "Australian Dollar", symbol: "AU$" },
  { code: "SGD", name: "Singapore Dollar", symbol: "SG$" },
];

const languageFor = (locale: Locale) => LANGUAGES.find((l) => l.code.toLowerCase() === locale) ?? LANGUAGES[0];

/**
 * Remembers the language for a year. The server reads the cookie, so every page is rendered in
 * the chosen language from the first byte (no English flash after a reload).
 */
function persistLocale(locale: Locale) {
  const code = locale.toUpperCase();
  document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; SameSite=Lax`;
  try {
    localStorage.setItem(LOCALE_COOKIE, code);
  } catch {
    // Storage can be unavailable (private mode); the cookie is what matters
  }
}

type RegionalSettingsContextType = {
  locale: Locale;
  selectedLanguage: LanguageOption;
  selectedCurrency: CurrencyOption;
  setLanguage: (lang: LanguageOption) => void;
  setLocale: (locale: Locale) => void;
  setCurrency: (curr: CurrencyOption) => void;
  /** Translates a message key; falls back to the given English when the key is missing. */
  t: (key: string, fallbackOrValues?: string | MessageValues, values?: MessageValues) => string;
  formatPrice: (amountInr: number) => string;
  /**
   * An amount in another currency (e.g. a USD plan price) shown in `toCode`, by default the viewer's
   * currency, at the current market rate. Undefined while rates load, for an unknown currency, or
   * when both currencies are the same (nothing to convert).
   */
  formatConverted: (amount: number, fromCode: string, toCode?: string) => string | undefined;
  /** Platform taxonomy names (not user text), so they are translated. */
  translateCategory: (categoryName: string) => string;
  translateCountry: (countryName: string) => string;
  translateUnit: (unitName: string) => string;
  /** User-entered text is shown exactly as written: these return their input unchanged. */
  translateProduct: (productName: string) => string;
  translateReelTitle: (title: string) => string;
  translateReelDescription: (desc: string) => string;
};

type MessageValues = Record<string, string | number | Date>;

const RegionalSettingsContext = createContext<RegionalSettingsContextType | null>(null);

/** A converted amount with its currency symbol, rounded to what matters at that size. */
export function formatInCurrency(value: number, currency: CurrencyOption): string {
  const sym = currency.symbol;
  if (currency.code === "JPY") return `${sym}${Math.round(value).toLocaleString("ja-JP")}`;
  if (currency.code === "INR") return `₹${Math.round(value).toLocaleString("en-IN")}`;
  if (value >= 100) return `${sym}${Math.round(value).toLocaleString("en-US")}`;
  if (value < 10) return `${sym}${value.toFixed(2)}`;
  return `${sym}${value.toFixed(1)}`;
}

const keepAsWritten = (text: string) => text;
const subscribeNever = () => () => {};

export function RegionalSettingsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const locale = toLocale(useLocale());
  const intl = useTranslations();
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(CURRENCIES[0]);

  // Re-render prices once the backend exchange rates arrive
  useSyncExternalStore(subscribeExchangeRates, getExchangeRatesSnapshot, getExchangeRatesSnapshot);
  // The server has no exchange rates, so the first client render must also show INR or hydration
  // fails; converted prices appear right after hydration.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  useEffect(() => {
    getApi()
      .platform.getExchangeRates()
      .then((res) => setExchangeRates(res.rates))
      .catch(() => {
        // Prices stay in INR when rates are unavailable
      });
  }, []);

  useEffect(() => {
    // The visitor's own choice wins; otherwise their location decides (not saved, so it can follow them)
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("seek_curr");
    } catch {
      // Storage unavailable (private mode): use the location
    }
    const code = saved && CURRENCIES.some((c) => c.code === saved) ? saved : browserLocationCurrency();
    const found = CURRENCIES.find((c) => c.code === code);
    if (found) setSelectedCurrency(found);
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      persistLocale(next);
      // Re-render the server components with the new messages; client state (scroll, open tabs) survives
      router.refresh();
    },
    [locale, router]
  );

  const handleSetCurrency = (curr: CurrencyOption) => {
    setSelectedCurrency(curr);
    try {
      localStorage.setItem("seek_curr", curr.code);
      document.cookie = `seek_curr=${curr.code}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}
  };

  // Stable per language, so it is safe in effect / callback dependency lists
  const t = useCallback(
    (key: string, fallbackOrValues?: string | MessageValues, values?: MessageValues): string => {
      const fallback = typeof fallbackOrValues === "string" ? fallbackOrValues : undefined;
      const vals = typeof fallbackOrValues === "object" ? fallbackOrValues : values;
      return intl.has(key) ? intl(key, vals) : fallback || key;
    },
    [intl]
  );

  const formatPrice = (amountInr: number): string => {
    // Rates come from the backend; until they load (or for an unknown currency) show INR
    const rate = hydrated ? rateFromInr(selectedCurrency.code) : undefined;
    if (selectedCurrency.code === "INR" || rate === undefined) {
      return `₹${amountInr.toLocaleString("en-IN")}`;
    }
    return formatInCurrency(amountInr * rate, selectedCurrency);
  };

  const formatConverted = (amount: number, fromCode: string, toCode: string = selectedCurrency.code) => {
    if (!hydrated || fromCode === toCode) return undefined;
    const to = CURRENCIES.find((c) => c.code === toCode);
    const fromRate = rateFromInr(fromCode);
    const toRate = rateFromInr(toCode);
    if (!to || !fromRate || !toRate) return undefined;
    return formatInCurrency((amount / fromRate) * toRate, to);
  };

  const zh = locale === "zh";
  const translateCategory = (name: string) => (zh ? ZH_CATEGORY_NAMES[name.trim()] ?? name : name);
  const translateCountry = (name: string) => (zh ? ZH_COUNTRY_NAMES[name.trim()] ?? name : name);
  const translateUnit = (unit: string) => (zh ? ZH_UNIT_NAMES[unit.trim().toLowerCase()] ?? unit : unit);

  return (
    <RegionalSettingsContext.Provider
      value={{
        locale,
        selectedLanguage: languageFor(locale),
        selectedCurrency,
        setLanguage: (lang) => setLocale(toLocale(lang.code)),
        setLocale,
        setCurrency: handleSetCurrency,
        t,
        formatPrice,
        formatConverted,
        translateCategory,
        translateCountry,
        translateUnit,
        translateProduct: keepAsWritten,
        translateReelTitle: keepAsWritten,
        translateReelDescription: keepAsWritten,
      }}
    >
      {children}
    </RegionalSettingsContext.Provider>
  );
}

export function useRegionalSettings() {
  const context = useContext(RegionalSettingsContext);
  if (!context) {
    // Fallback safe values for SSR or unmounted state
    return {
      locale: "en" as Locale,
      selectedLanguage: LANGUAGES[0],
      selectedCurrency: CURRENCIES[0],
      setLanguage: () => {},
      setLocale: () => {},
      setCurrency: () => {},
      t: (key: string, fallbackOrValues?: string | MessageValues) => (typeof fallbackOrValues === "string" ? fallbackOrValues : key),
      formatPrice: (amountInr: number) => `₹${amountInr.toLocaleString()}`,
      formatConverted: () => undefined,
      translateCategory: keepAsWritten,
      translateCountry: keepAsWritten,
      translateUnit: keepAsWritten,
      translateProduct: keepAsWritten,
      translateReelTitle: keepAsWritten,
      translateReelDescription: keepAsWritten,
    };
  }
  return context;
}
