import { describe, expect, it } from "vitest";
import {
  cleanFactoryPlanContent,
  defaultFactoryPlanContent,
  factoryPlanFeatureCount,
  matrixCell,
} from "./plan-content";

describe("built-in plan text", () => {
  it("keeps today's plans, table and remarks", () => {
    const content = defaultFactoryPlanContent();
    expect(content.plans.vip.title).toBe("VIP GLOBAL PARTNER");
    expect(content.plans.premium.features).toHaveLength(10);
    expect(content.plans.strategic.notIncluded).toHaveLength(0);
    // 13 + 7 + 11 rows (the old tab said 29)
    expect(factoryPlanFeatureCount(content)).toBe(31);
    expect(content.remarks).toHaveLength(7);
  });

  it("shows the Basic renewal in yuan once rates load", () => {
    expect(defaultFactoryPlanContent("¥2,150").plans.basic.priceDetail).toContain("¥2,150");
    expect(defaultFactoryPlanContent().plans.basic.priceDetail).toContain("$300");
    expect(defaultFactoryPlanContent().plans.basic.features).toContain("3 Video Listings (3 支视频上传)");
  });

  it("quotes the Basic fee, free places and limits an admin set", () => {
    const content = defaultFactoryPlanContent("¥2,800", {
      basicUsd: 400,
      freeSlots: 600,
      limits: { basic: { products: 5, videos: 4 }, premium: { products: 25, videos: 1000 } },
    });
    const basic = content.plans.basic;
    expect(basic.period).toBe("Year 1 (First 600)");
    expect(basic.priceDetail).toBe("Then ¥2,800/yr (≈ USD 400/yr, from the 601st factory)");
    expect(basic.priceDetailCn).toContain("前 600 家");
    expect(basic.features).toContain("4 Video Listings (4 支视频上传)");
    expect(basic.features).toContain("5 Product Listings (5 款产品展示)");
    // An unlimited video cap is the old, uncapped state: the advertised number stays
    expect(content.plans.premium.features).toContain("20 Video Listings (20 支视频上传)");
    expect(content.plans.premium.features).toContain("25 Product Listings (25 款产品展示)");
    const rows = content.matrix.flatMap((section) => section.items);
    expect(rows.find((r) => r.name.startsWith("Maximum Video"))?.basic).toBe("4 Videos");
    expect(rows.find((r) => r.name.startsWith("Maximum Product"))?.premium).toBe("25 Products");
  });

  it("quotes VIP and Strategic caps once an admin sets them", () => {
    const unlimited = defaultFactoryPlanContent();
    expect(unlimited.plans.vip.features).toContain("Unlimited Videos & Products (无限视频与产品)");
    expect(unlimited.plans.strategic.features).toContain("Unlimited Listings with Priority Placement");

    const capped = defaultFactoryPlanContent(undefined, {
      limits: { vip: { products: 200, videos: 1000 }, strategic: { products: 500, videos: 300 } },
    });
    expect(capped.plans.vip.features).toContain("Unlimited Videos & 200 Products (无限视频与 200 款产品)");
    expect(capped.plans.strategic.features).toContain("300 Videos & 500 Products with Priority Placement");
    const rows = capped.matrix.flatMap((section) => section.items);
    const videos = rows.find((r) => r.name.startsWith("Maximum Video"));
    const products = rows.find((r) => r.name.startsWith("Maximum Product"));
    expect([videos?.vip, videos?.strategic]).toEqual(["Unlimited", "300 Videos"]);
    expect([products?.vip, products?.strategic]).toEqual(["200 Products", "500 Products"]);
  });

  it("drops the free-year wording when no places are free", () => {
    const basic = defaultFactoryPlanContent(undefined, { basicUsd: 300, freeSlots: 0 }).plans.basic;
    expect(basic.period).toBe("/ Year (年费)");
    expect(basic.priceDetail).toBe("Yearly listing fee (≈ USD 300/yr)");
    expect(basic.badge).toBe("Starter");
  });
});

describe("matrixCell", () => {
  it("turns Yes and No into a tick and a dash", () => {
    const row = { name: "Logo", basic: "Yes", premium: "no", vip: "Featured", strategic: "" };
    expect(matrixCell(row, "basic")).toBe("yes");
    expect(matrixCell(row, "premium")).toBe("no");
    expect(matrixCell(row, "vip")).toBe("Featured");
    expect(matrixCell(row, "strategic")).toBe("no");
  });
});

describe("cleanFactoryPlanContent", () => {
  it("trims and leaves out empty points, rows and remarks", () => {
    const draft = defaultFactoryPlanContent();
    draft.plans.premium.features = ["  First point ", "", "   "];
    draft.matrix = [{ category: " Display ", items: [{ name: " Logo ", basic: " Yes " }, { name: "  " }] }];
    draft.remarks = [{ title: "Fees", body: " None " }, { title: "", body: "" }];
    const { content, errors } = cleanFactoryPlanContent(draft);
    expect(errors).toEqual([]);
    expect(content.plans.premium.features).toEqual(["First point"]);
    expect(content.matrix).toEqual([
      { category: "Display", items: [{ name: "Logo", basic: "Yes", premium: "", vip: "", strategic: "" }] },
    ]);
    expect(content.remarks).toEqual([{ title: "Fees", body: "None" }]);
  });

  it("says what still needs fixing", () => {
    const draft = defaultFactoryPlanContent();
    draft.heading = " ";
    draft.plans.vip.title = "";
    draft.plans.basic.features = Array.from({ length: 31 }, (_, i) => `Point ${i}`);
    draft.matrix = [{ category: "", items: [{ name: "Row" }] }];
    draft.remarks = [{ title: "", body: "Body only" }];
    expect(cleanFactoryPlanContent(draft).errors).toEqual([
      "Basic: up to 30 points in each list.",
      "Give the VIP plan a name.",
      "Every comparison section needs a title.",
      "Every remark needs a title.",
      "Add a heading.",
    ]);
  });
});
