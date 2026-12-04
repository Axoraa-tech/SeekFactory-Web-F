import { describe, expect, it } from "vitest";
import { seekPostingBlock } from "./seek-posting";
import type { FactoryVerification } from "@/shared/api/contracts";

const v = (status: FactoryVerification["status"], rejectionReason?: string) => ({ status, rejectionReason }) as FactoryVerification;

describe("seekPostingBlock", () => {
  it("lets approved factories post", () => {
    expect(seekPostingBlock(v("APPROVED"))).toBeNull();
  });

  it("blocks factories awaiting approval", () => {
    expect(seekPostingBlock(v("PENDING"))).toEqual({ status: "PENDING" });
  });

  it("blocks rejected factories and keeps the reason", () => {
    expect(seekPostingBlock(v("REJECTED", "Licence unreadable"))).toEqual({ status: "REJECTED", reason: "Licence unreadable" });
  });

  it("leaves the decision to the API when the status is unknown", () => {
    expect(seekPostingBlock(null)).toBeNull();
    expect(seekPostingBlock(undefined)).toBeNull();
  });
});
