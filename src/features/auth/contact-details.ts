import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";
import { COUNTRY_NAMES } from "@/shared/config/country-names";

/** Buyers finish sign-up here when their account has no phone or no country (e.g. after Google). */
export const FINISH_SIGNUP_PATH = "/finish-signup";

type ContactFields = { role: "Buyer" | "Supplier"; phone?: string | null; country?: string | null };

/**
 * Every buyer gives a phone number and a country, however they joined. Google sign-ups and
 * accounts made before the country was asked for can lack them.
 */
export function needsContactDetails(user: ContactFields | null | undefined): boolean {
  if (!user || user.role !== "Buyer") return false;
  return !user.phone?.trim() || !user.country?.trim();
}

/** Link to the finish sign-up step that returns to `next` afterwards. */
export function finishSignupHref(next?: string): string {
  return next && next !== "/" ? `${FINISH_SIGNUP_PATH}?${new URLSearchParams({ next })}` : FINISH_SIGNUP_PATH;
}

/**
 * Country name from an ISO code ("gb" → "United Kingdom"). Accounts store the English name, the
 * same one the mobile app stores; pass the page locale for the name people read.
 */
export function countryName(iso2: string, locale = "en"): string {
  const code = iso2.toUpperCase();
  if (locale.toLowerCase().startsWith("en") && COUNTRY_NAMES[code]) return COUNTRY_NAMES[code];
  try {
    return new Intl.DisplayNames([locale, "en"], { type: "region" }).of(code) ?? COUNTRY_NAMES[code] ?? code;
  } catch {
    return COUNTRY_NAMES[code] ?? code;
  }
}

/** ISO code for a stored country (an English name such as "India", or a code such as "IN"). */
export function countryCodeFromName(country: string | null | undefined): string | undefined {
  const wanted = country?.trim().toLowerCase();
  if (!wanted) return undefined;
  const code = getCountries().find((c) => c.toLowerCase() === wanted || countryName(c).toLowerCase() === wanted);
  return code?.toLowerCase();
}

/**
 * Country to start the form on: the saved one when the saved number fits it (+44 is the UK, and
 * also Guernsey, Jersey and the Isle of Man), else the number's own country.
 */
export function startingCountry(phone: string | null | undefined, country: string | null | undefined): string | undefined {
  const named = countryCodeFromName(country);
  const parsed = parsePhoneNumberFromString(phone || "");
  if (!parsed) return named;
  if (named && callingCode(named) === parsed.countryCallingCode) return named;
  return parsed.country?.toLowerCase() ?? named;
}

function callingCode(iso2: string): string | undefined {
  try {
    return getCountryCallingCode(iso2.toUpperCase() as CountryCode);
  } catch {
    return undefined;
  }
}

/**
 * The same number under another country's calling code, so changing the country keeps what was
 * typed: "+1 415 555 2671" → "+44 4155552671" for "gb".
 */
export function phoneWithCountry(phone: string, iso2: string): string {
  let dial: string;
  try {
    dial = `+${getCountryCallingCode(iso2.toUpperCase() as CountryCode)}`;
  } catch {
    return ""; // no calling code known: the phone field fills in its own
  }
  const parsed = parsePhoneNumberFromString(phone || "");
  return parsed?.nationalNumber ? `${dial}${parsed.nationalNumber}` : dial;
}
