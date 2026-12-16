"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { defaultCountries, parseCountry } from "react-international-phone";
import { useLocale, useTranslations } from "next-intl";
import { countryName } from "@/features/auth/contact-details";
import { isPhoneCountryAllowed, type PhoneAudience } from "@/features/auth/phone-country-policy";

/**
 * Where the buyer is. The phone number below it takes this country's calling code. Rendered after
 * mount: country names come from the browser, and the server's could differ.
 */
export function CountrySelect({ value, onChange, audience = "buyer" }: {
  /** ISO code, lower case ("in"). */
  value: string | undefined;
  onChange: (iso2: string) => void;
  audience?: PhoneAudience;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const id = useId();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const options = useMemo(() => {
    if (!mounted) return [];
    return defaultCountries
      .map((c) => parseCountry(c).iso2)
      .filter((iso2) => isPhoneCountryAllowed(iso2, audience))
      .map((iso2) => ({ iso2, name: countryName(iso2, locale) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [mounted, audience, locale]);

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-ink">{t("auth.card.country")}</label>
      {mounted && value ? (
        <div className="relative">
          <select
            id={id}
            name="country"
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            autoComplete="country"
            className="h-10 sm:h-10.5 w-full appearance-none rounded-xl border border-slate-300 bg-white pl-3.5 pr-9 text-sm text-ink outline-none transition focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
          >
            {options.map((o) => (
              <option key={o.iso2} value={o.iso2}>{o.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        </div>
      ) : <div className="h-10 sm:h-10.5 rounded-xl border border-slate-300" aria-hidden="true" />}
    </div>
  );
}
