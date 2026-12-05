import type { FactoryVerification } from "@/shared/api/contracts";

export type SeekPostingBlock = { status: "PENDING" | "REJECTED"; reason?: string };

/**
 * Why this factory may not post video seeks yet, or null when it may. Mirrors the API rule
 * (FactoryServiceImpl.requireApprovedForSeeks): only approved factories post or relist seeks.
 * Unknown verification (not loaded / older API) is not blocked here; the API still decides.
 */
export function seekPostingBlock(verification: FactoryVerification | null | undefined): SeekPostingBlock | null {
  if (!verification || verification.status === "APPROVED") return null;
  if (verification.status === "REJECTED") return { status: "REJECTED", reason: verification.rejectionReason || undefined };
  return { status: "PENDING" };
}
