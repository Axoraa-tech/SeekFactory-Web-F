import { describe, expect, it } from "vitest";
import type { BuyerPlan } from "@/entities/plan";
import { buildPricing, customPlanName, planPeriodKey } from "./use-buyer-plan";

const plans = (free: Partial<BuyerPlan> = {}): BuyerPlan[] => [
  { code: "free", name: "Free", priceInr: 0, priceCny: 0, features: [], ...free },
  { code: "pro", name: "Pro", priceInr: 1, priceCny: 10, features: [] },
  { code: "enterprise", name: "Enterprise", priceInr: 10, priceCny: 50, features: [] },
];

describe("buyer plan pricing", () => {
  it("uses the Free price an admin set instead of always 0", () => {
    const india = buildPricing(plans({ priceInr: 49, priceCny: 5 }), "india");
    expect(india.freeAmount).toBe(49);
    expect(india.freePrice).toBe("₹49");

    const china = buildPricing(plans({ priceInr: 49, priceCny: 5 }), "china");
    expect(china.freeAmount).toBe(5);
    expect(china.freePrice).toBe("¥5");
  });

  it("knows no Free price until the plans load", () => {
    expect(buildPricing([], "india").freeAmount).toBeNull();
  });
});

describe("customPlanName", () => {
  it("is the admin's name once a plan is renamed", () => {
    expect(customPlanName(plans({ name: "  Basic Buyer " }), "free")).toBe("Basic Buyer");
  });

  it("is null while a plan keeps its starting name, so screens show their translated name", () => {
    expect(customPlanName(plans(), "free")).toBeNull();
    expect(customPlanName(plans({ name: "free" }), "free")).toBeNull();
    expect(customPlanName(plans(), "pro")).toBeNull();
    expect(customPlanName([], "enterprise")).toBeNull();
  });
});

describe("planPeriodKey", () => {
  const withPeriod = (billingPeriod?: BuyerPlan["billingPeriod"]) =>
    plans().map((p) => (p.code === "pro" ? { ...p, billingPeriod } : p));

  it("follows the billing period an admin set", () => {
    expect(planPeriodKey(withPeriod("ONE_TIME"), "pro", 1)).toBe("plans.period.oneTime");
    expect(planPeriodKey(withPeriod("MONTHLY"), "pro", 1)).toBe("plans.period.monthly");
    expect(planPeriodKey(withPeriod("YEARLY"), "pro", 1)).toBe("plans.period.yearly");
  });

  it("is one-time when the backend sends none", () => {
    expect(planPeriodKey(withPeriod(undefined), "pro", 1)).toBe("plans.period.oneTime");
  });

  it("is forever for Free only while it costs nothing", () => {
    expect(planPeriodKey(plans(), "free", 0)).toBe("plans.period.forever");
    expect(planPeriodKey([], "free", null)).toBe("plans.period.forever");
    expect(planPeriodKey(plans({ priceInr: 49 }), "free", 49)).toBe("plans.period.oneTime");
  });
});
