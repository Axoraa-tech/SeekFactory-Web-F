"use client";

import Link from "next/link";
import { Clock3, ShieldAlert, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SeekPostingBlock } from "./seek-posting";

/** Tells a factory why it cannot upload videos yet (awaiting approval, or rejected). */
export function SeekApprovalNotice({ block, onClose }: { block: SeekPostingBlock; onClose?: () => void }) {
  const t = useTranslations();
  const rejected = block.status === "REJECTED";
  const Icon = rejected ? ShieldAlert : Clock3;
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
        rejected ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"
      }`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-bold">
          {rejected ? t("seller.approval.rejectedTitle") : t("seller.approval.pendingTitle")}
        </p>
        <p>
          {rejected
            ? t("seller.approval.rejectedBody", { reason: block.reason ? ` (${block.reason})` : "" })
            : t("seller.approval.pendingBody")}
        </p>
        {rejected && (
          <Link href="/factory/verify" className="inline-block pt-1 font-bold underline">
            {t("seller.dashboard.resubmitDetails")}
          </Link>
        )}
      </div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="shrink-0 rounded p-0.5 hover:bg-black/5">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
