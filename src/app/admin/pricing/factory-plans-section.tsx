"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Loader2, Pencil } from "lucide-react";
import { adminData, type AdminManufacturerPlan } from "@/shared/api/admin-api";
import { Modal, Pill, useToast } from "@/features/admin/ui";

const money = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
/** The backend's highest limit; it means unlimited. */
const UNLIMITED = 1000;

type Draft = {
  code: AdminManufacturerPlan["code"];
  name: string;
  priceUsd: string;
  productLimit: string;
  productsUnlimited: boolean;
  videoLimit: string;
  videosUnlimited: boolean;
  freeSlots: string;
};

const allowance = (limit: number | undefined, noun: string) =>
  limit === undefined || limit >= UNLIMITED ? `Unlimited ${noun}s` : `Up to ${limit} ${noun}${limit === 1 ? "" : "s"}`;

/**
 * Factory membership plans: yearly price, how many products and video seeks each plan allows, and
 * how many approved factories get the Basic listing free. Factories see the price (in yuan, with the
 * dollar price under it) in the seller hub and pay the dollar price set here.
 */
export function FactoryPlansSection() {
  const toast = useToast();
  const [plans, setPlans] = useState<AdminManufacturerPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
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

  const edit = (p: AdminManufacturerPlan) => {
    const videos = p.videoLimit ?? UNLIMITED;
    setDraft({
      code: p.code,
      name: p.name,
      priceUsd: String(p.priceUsd),
      productLimit: p.productLimit >= UNLIMITED ? "" : String(p.productLimit),
      productsUnlimited: p.productLimit >= UNLIMITED,
      videoLimit: videos >= UNLIMITED ? "" : String(videos),
      videosUnlimited: videos >= UNLIMITED,
      freeSlots: p.freeSlots === undefined ? "" : String(p.freeSlots),
    });
  };

  const save = async () => {
    if (!draft) return;
    const priceUsd = Number(draft.priceUsd);
    if (draft.priceUsd.trim() === "" || !Number.isFinite(priceUsd) || priceUsd < 0) return toast("error", "Price must be 0 or more");
    const productLimit = draft.productsUnlimited ? UNLIMITED : Number(draft.productLimit);
    if (!Number.isInteger(productLimit) || productLimit < 1 || productLimit > UNLIMITED) {
      return toast("error", `Products must be a whole number from 1 to ${UNLIMITED - 1}, or unlimited`);
    }
    const videoLimit = draft.videosUnlimited ? UNLIMITED : Number(draft.videoLimit);
    if (draft.videoLimit.trim() === "" && !draft.videosUnlimited) return toast("error", "Enter the number of videos, or tick unlimited");
    if (!Number.isInteger(videoLimit) || videoLimit < 0 || videoLimit > UNLIMITED) {
      return toast("error", `Videos must be a whole number from 0 to ${UNLIMITED - 1}, or unlimited`);
    }
    const isBasic = draft.code === "basic";
    const freeSlots = Number(draft.freeSlots);
    if (isBasic && (draft.freeSlots.trim() === "" || !Number.isInteger(freeSlots) || freeSlots < 0)) {
      return toast("error", "Free places must be a whole number, 0 or more");
    }
    setSaving(true);
    try {
      await adminData.setManufacturerPlan(draft.code, {
        priceUsd,
        productLimit,
        videoLimit,
        ...(isBasic ? { freeSlots } : {}),
      });
      toast("success", `${draft.name} plan updated`);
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
        Yearly prices manufacturers pay (Global Enterprise Membership Plans) and what each plan allows. Factories see
        the price in yuan at today&apos;s rate, with the dollar price under it. A price change applies to new payments;
        payments already submitted keep their amount. Plan names, the points on each card, the comparison table and
        the remarks are edited under Edit plan text.
      </p>

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error} <button onClick={load} className="underline font-medium">Retry</button>
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(plans ?? []).map((p) => {
          const isBasic = p.code === "basic";
          const slotsLeft = isBasic && p.freeSlots !== undefined && p.freeSlotsUsed !== undefined
            ? Math.max(0, p.freeSlots - p.freeSlotsUsed) : null;
          return (
            <div key={p.code} className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="text-lg font-semibold text-slate-900">{p.name}</p>
                {p.priceUsd <= 0 ? <Pill>Free</Pill> : isBasic && slotsLeft ? <Pill tone="green">Free places left</Pill> : <Pill tone="amber">Paid</Pill>}
              </div>
              <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">
                ${money(p.priceUsd)}<span className="text-sm font-normal text-slate-500"> /year</span>
              </p>
              {isBasic && p.freeSlots !== undefined && (
                <p className="mt-1 text-xs text-slate-500">
                  Free for the first {p.freeSlots.toLocaleString("en-US")} approved factories
                  {p.freeSlotsUsed !== undefined && <> · {p.freeSlotsUsed.toLocaleString("en-US")} approved so far</>}
                </p>
              )}
              <ul className="mt-3 flex-1 space-y-1 text-sm text-slate-600">
                <li>{allowance(p.productLimit, "product")}</li>
                <li>{allowance(p.videoLimit, "video")}</li>
                <li className="text-slate-400">1 chairman / factory tour video</li>
              </ul>
              <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
                <button
                  onClick={() => edit(p)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  aria-label={`Edit ${p.name} plan`}
                >
                  <Pencil className="h-4 w-4" /> Edit plan
                </button>
              </div>
            </div>
          );
        })}
        {!plans && !error && Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-48 rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-full animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <Modal open={!!draft} onClose={() => !saving && setDraft(null)} title={draft ? `${draft.name} plan` : ""}>
        {draft && (
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <Field
              label={draft.code === "basic" ? "Yearly fee (US$) once the free places are taken" : "Price (US$ per year)"}
            >
              <input
                type="number"
                min="0"
                step="0.01"
                value={draft.priceUsd}
                autoFocus
                onChange={(e) => setDraft({ ...draft, priceUsd: e.target.value })}
                className={INPUT}
              />
            </Field>

            {draft.code === "basic" && (
              <Field
                label="Free places"
                hint="How many approved factories get the Basic listing free. Factories after that see the fee and a Pay button in their plans. Set 0 to charge every new factory."
              >
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draft.freeSlots}
                  onChange={(e) => setDraft({ ...draft, freeSlots: e.target.value })}
                  className={INPUT}
                  aria-label="Free places"
                />
              </Field>
            )}

            <Field
              label="Products"
              hint="Factories on this plan that are still on the old limit move to the new one; limits you raised for one factory stay. Lowering it never removes products."
            >
              <LimitInput
                value={draft.productLimit}
                unlimited={draft.productsUnlimited}
                min={1}
                name="Products"
                onChange={(productLimit, productsUnlimited) => setDraft({ ...draft, productLimit, productsUnlimited })}
              />
            </Field>

            <Field
              label="Videos"
              hint="Video seeks a factory on this plan can post (paused ones count). Factories already above a new limit keep their videos but cannot post more."
            >
              <LimitInput
                value={draft.videoLimit}
                unlimited={draft.videosUnlimited}
                min={0}
                name="Videos"
                onChange={(videoLimit, videosUnlimited) => setDraft({ ...draft, videoLimit, videosUnlimited })}
              />
            </Field>

            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              Every factory has one chairman / factory tour video on its profile, on every plan. If you saved your own
              plan text, update the numbers on the cards under Edit plan text too.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDraft(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-400 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}Save plan
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}

const INPUT = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 disabled:bg-slate-50 disabled:text-slate-400";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function LimitInput({ value, unlimited, min, name, onChange }: {
  value: string;
  unlimited: boolean;
  min: number;
  name: string;
  onChange: (value: string, unlimited: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="number"
        min={min}
        max={UNLIMITED - 1}
        step="1"
        value={unlimited ? "" : value}
        disabled={unlimited}
        placeholder={unlimited ? "Unlimited" : ""}
        onChange={(e) => onChange(e.target.value, false)}
        className={INPUT}
        aria-label={name}
      />
      <label className="flex shrink-0 items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          checked={unlimited}
          onChange={(e) => onChange(value, e.target.checked)}
          className="h-4 w-4 accent-orange-500"
          aria-label={`${name} unlimited`}
        />
        Unlimited
      </label>
    </div>
  );
}
