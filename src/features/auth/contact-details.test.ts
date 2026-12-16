import { describe, expect, it } from "vitest";
import {
  countryCodeFromName,
  countryName,
  finishSignupHref,
  needsContactDetails,
  phoneWithCountry,
  startingCountry,
} from "./contact-details";

describe("needsContactDetails", () => {
  it("asks buyers without a phone or a country", () => {
    expect(needsContactDetails({ role: "Buyer", phone: "", country: "India" })).toBe(true);
    expect(needsContactDetails({ role: "Buyer", phone: "+919876543210", country: "" })).toBe(true);
    expect(needsContactDetails({ role: "Buyer", phone: undefined, country: undefined })).toBe(true);
  });

  it("lets complete buyers, manufacturers and guests through", () => {
    expect(needsContactDetails({ role: "Buyer", phone: "+919876543210", country: "India" })).toBe(false);
    expect(needsContactDetails({ role: "Supplier", phone: "", country: "" })).toBe(false);
    expect(needsContactDetails(null)).toBe(false);
  });
});

describe("finishSignupHref", () => {
  it("returns to where the buyer was going", () => {
    expect(finishSignupHref("/profile?welcome=1")).toBe("/finish-signup?next=%2Fprofile%3Fwelcome%3D1");
    expect(finishSignupHref("/")).toBe("/finish-signup");
    expect(finishSignupHref()).toBe("/finish-signup");
  });
});

describe("country names", () => {
  it("stores the same English names as the mobile app", () => {
    expect(countryName("gb")).toBe("United Kingdom");
    expect(countryName("HK")).toBe("Hong Kong");
    expect(countryName("in")).toBe("India");
  });

  it("shows names in the page language", () => {
    expect(countryName("de", "de")).toBe("Deutschland");
  });

  it("finds the code of a stored country", () => {
    expect(countryCodeFromName("United Kingdom")).toBe("gb");
    expect(countryCodeFromName("india")).toBe("in");
    expect(countryCodeFromName("IN")).toBe("in");
    expect(countryCodeFromName("")).toBeUndefined();
    expect(countryCodeFromName("Atlantis")).toBeUndefined();
  });
});

describe("phone and country", () => {
  it("starts on the saved country when the saved number fits it", () => {
    // +44 7911 is a Guernsey range, but a UK account keeps the UK
    expect(startingCountry("+447911123456", "United Kingdom")).toBe("gb");
    expect(startingCountry("+447911123456", "")).toBe("gg");
    expect(startingCountry("+447400123456", undefined)).toBe("gb");
    // A number from elsewhere wins: the phone field keeps its calling code
    expect(startingCountry("+919876543210", "United Kingdom")).toBe("in");
    expect(startingCountry("", "Canada")).toBe("ca");
    expect(startingCountry(undefined, undefined)).toBeUndefined();
  });

  it("keeps the typed number when the country changes", () => {
    expect(phoneWithCountry("+919876543210", "gb")).toBe("+449876543210");
    expect(phoneWithCountry("", "ae")).toBe("+971");
    expect(phoneWithCountry("+91", "us")).toBe("+1");
  });
});
