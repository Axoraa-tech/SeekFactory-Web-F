"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { isValidPhoneNumber, parsePhoneNumberFromString } from "libphonenumber-js/max";
import { getApi } from "@/shared/api";
import { CountrySelect } from "@/features/auth/country-select";
import { InternationalPhoneField } from "@/features/auth/international-phone-field";
import { isPhoneCountryAllowed, isSignupPhoneAllowed, suggestedPhoneCountry } from "@/features/auth/phone-country-policy";
import { countryName, phoneWithCountry, startingCountry } from "@/features/auth/contact-details";

/** Country and phone for a buyer account that has none yet; the email is already on the account. */
export function FinishSignupForm({ email, phone: savedPhone, country: savedCountry, next }: {
  email?: string;
  phone?: string;
  country?: string;
  /** Where to go once saved. */
  next: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [country, setCountry] = useState<string>();
  const [phone, setPhone] = useState(savedPhone ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Start from what the account has, else the browser's suggestion
  useEffect(() => {
    const known = startingCountry(savedPhone, savedCountry);
    if (known && isPhoneCountryAllowed(known, "buyer")) {
      setCountry(known);
      return;
    }
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    const suggested = suggestedPhoneCountry(languages, "buyer");
    setCountry(suggested);
    setPhone((current) => (current ? phoneWithCountry(current, suggested) : current));
  }, [savedCountry, savedPhone]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!country) {
      setError(t("auth.card.chooseCountry"));
      return;
    }
    if (!isValidPhoneNumber(phone || "")) {
      setError(t("auth.card.enterAValidPhoneNumber"));
      return;
    }
    if (!isSignupPhoneAllowed(phone, "buyer")) {
      setError(t("auth.card.buyerPhoneNotChina"));
      return;
    }
    setSaving(true);
    try {
      await getApi().session.updateProfile({
        phone: parsePhoneNumberFromString(phone)?.number,
        // Stored in English, like sign-up
        country: countryName(country),
      });
      router.push(next);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : t("auth.card.authenticationFailedPleaseCheckYour"));
      setSaving(false);
    }
  }

  async function signOut() {
    await getApi().session.logout("Buyer").catch(() => {});
    router.push("/");
    router.refresh();
  }

  return (
    <div className="w-full max-w-[400px] rounded-xl border border-line bg-white px-5 sm:px-6 py-6 sm:py-8 shadow-card">
      <h1 className="mb-1 text-2xl sm:text-[28px] font-bold tracking-tight text-ink">{t("auth.finish.title")}</h1>
      <p className="mb-5 text-xs sm:text-sm leading-relaxed text-ink-muted">{t("auth.finish.body")}</p>

      <form onSubmit={onSubmit} className="space-y-3">
        {email ? (
          <div className="space-y-1">
            <p className="text-xs font-medium text-ink">{t("common.email")}</p>
            <p className="flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-ink-muted">{email}</p>
          </div>
        ) : null}

        <CountrySelect
          value={country}
          onChange={(iso2) => {
            setCountry(iso2);
            setPhone((current) => phoneWithCountry(current, iso2));
          }}
        />
        <InternationalPhoneField audience="buyer" country={country} value={phone} onChange={setPhone} />

        {error ? <p className="text-center text-xs sm:text-sm font-medium text-red-600">{error}</p> : null}

        <button
          type="submit"
          disabled={saving || !country}
          className="sf-btn-commit h-10 sm:h-10.5 w-full rounded-full bg-brand-orange text-sm font-bold text-white transition-all hover:bg-[#d85b17] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          {saving ? t("auth.card.pleaseWait") : t("auth.finish.continue")}
        </button>
      </form>

      <button
        type="button"
        onClick={() => void signOut()}
        className="sf-btn-soft mt-3 w-full text-center text-xs font-semibold text-slate-500 hover:text-ink hover:underline cursor-pointer"
      >
        {t("userMenu.signOut")}
      </button>
    </div>
  );
}
