"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Loader2, Pencil } from "lucide-react";
import { adminData, type AdminManufacturerPlan } from "@/shared/api/admin-api";
import { Modal, Pill, useToast } from "@/features/admin/ui";

const money = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });

/**
 * Annual prices of the factory membership plans. Factories see them (in yuan, with the dollar
 * price under it) in the seller hub, and pay the dollar price set here.
 */
export function FactoryPlansSection() {
  const toast = useToast();
  const [plans, setPlans] = useState<AdminManufacturerPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ code: string; name: string; priceUsd: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setPlans((await adminData.manufacturerPlans()).map((p) => ({ ...p, priceUsd: Number(p.priceUsd) })));
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!draft) return;
    const priceUsd = Number(draft.priceUsd);
    if (!Number.isFinite(priceUsd) || priceUsd < 0) return toast("error", "Price must be 0 or more");
    setSaving(true);
    try {
      await adminData.setManufacturerPlanPrice(draft.code, priceUsd);
      toast("success", `${draft.name} price updated`);
      setDraft(null);
      await load();
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Factory membership plans</h2>
        <Link
          href="/admin/pricing/plan-text"
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <FileText className="h-4 w-4" /> Edit plan text
        </Link>
      </div>
      <p className="mt-1 mb-4 text-sm text-slate-500">
        Yearly prices manufacturers pay (Global Enterprise Membership Plans). Factories see the price in yuan at
        today&apos;s rate, with the dollar price under it. A change applies to new payments; payments already
        submitted keep their amount. Plan names, the points on each card, the comparison table and the
        remarks are edited under Edit plan text.
      </p>

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error} <button onClick={load} className="underline font-medium">Retry</button>
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(plans ?? []).map((p) => (
          <div key={p.code} className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="text-lg font-semibold text-slate-900">{p.name}</p>
              {p.priceUsd > 0 ? <Pill tone="amber">Paid</Pill> : <Pill>Free</Pill>}
            </div>
            <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">
              ${money(p.priceUsd)}<span className="text-sm font-normal text-slate-500"> /year</span>
            </p>
            <p className="mt-1 flex-1 text-sm text-slate-500">
              Up to {p.productLimit >= 1000 ? "unlimited" : p.productLimit} products
            </p>
            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              {p.code === "basic" ? (
                <span className="py-2 text-xs text-slate-400">Free plan: price fixed</span>
              ) : (
                <button
                  onClick={() => setDraft({ code: p.code, name: p.name, priceUsd: String(p.priceUsd) })}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  aria-label={`Edit ${p.name} price`}
                >
                  <Pencil className="h-4 w-4" /> Edit price
                </button>
              )}
            </div>
          </div>
        ))}
        {!plans && !error && Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-48 rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-full animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <Modal open={!!draft} onClose={() => !saving && setDraft(null)} title={draft ? `${draft.name} plan price` : ""}>
        {draft && (
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Price (US$ per year)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.priceUsd}
                autoFocus
                onChange={(e) => setDraft({ ...draft, priceUsd: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDraft(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-400 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}Save price
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
