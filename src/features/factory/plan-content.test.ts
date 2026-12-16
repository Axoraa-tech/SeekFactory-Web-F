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
