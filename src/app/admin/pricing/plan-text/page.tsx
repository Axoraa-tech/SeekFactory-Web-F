"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import type { FactoryMembershipPlan, FactoryPlanContent, FactoryPlanCopy, FactoryPlanMatrixRow } from "@/entities/plan";
import { AdminApiError, adminData } from "@/shared/api/admin-api";
import { Modal, PageHeader, Pill, formatDate, useToast } from "@/features/admin/ui";
import { FactoryPricingModal } from "@/features/factory/components/factory-pricing-modal";
import {
  FACTORY_PLAN_ORDER,
  PLAN_TEXT_LIMITS,
  cleanFactoryPlanContent,
  defaultFactoryPlanContent,
} from "@/features/factory/plan-content";

const PLAN_TABS: Record<FactoryMembershipPlan, string> = {
  basic: "Basic Listing",
  premium: "Premium",
  vip: "VIP Global Partner",
  strategic: "Strategic Global VIP",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500";

/** Swaps an item with its neighbour; out-of-range moves leave the list as it is. */
function move<T>(items: T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/**
 * Admin > Pricing Config > Plan text: everything factories read about the membership plans
 * (cards, comparison table, remarks). Prices are set on the Pricing Config page.
 */
export default function FactoryPlanTextPage() {
  const router = useRouter();
  const toast = useToast();
  const [saved, setSaved] = useState<FactoryPlanContent | null>(null);
  const [draft, setDraft] = useState<FactoryPlanContent | null>(null);
  const [baseline, setBaseline] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<FactoryMembershipPlan>("basic");
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const start = useCallback((content: FactoryPlanContent | null) => {
    setSaved(content);
    const text = content ?? defaultFactoryPlanContent();
    setDraft(text);
    setBaseline(JSON.stringify(cleanFactoryPlanContent(text).content));
  }, []);

  const load = useCallback(async () => {
    try {
      start(await adminData.factoryPlanContent());
      setError(null);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) return router.replace("/admin/login");
      setError((err as Error).message);
    }
  }, [router, start]);

  useEffect(() => { load(); }, [load]);

  const cleaned = useMemo(() => (draft ? cleanFactoryPlanContent(draft) : null), [draft]);
  const dirty = !!cleaned && JSON.stringify(cleaned.content) !== baseline;

  const save = async () => {
    if (!cleaned) return;
    if (cleaned.errors.length) return toast("error", cleaned.errors[0]);
    setSaving(true);
    try {
      start(await adminData.saveFactoryPlanContent(cleaned.content));
      toast("success", "Plan text saved. Factories see it now.");
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    setSaving(true);
    try {
      await adminData.resetFactoryPlanContent();
      start(null);
      setConfirmReset(false);
      toast("success", "Back to the built-in plan text");
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const setCopy = (patch: Partial<FactoryPlanCopy>) =>
    draft && setDraft({ ...draft, plans: { ...draft.plans, [plan]: { ...draft.plans[plan], ...patch } } });

  return (
    <div>
      <Link href="/admin/pricing" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Pricing Config
      </Link>
      <PageHeader
        title="Factory plan text"
        subtitle="Everything manufacturers read before they choose a membership plan: the plan cards, the comparison table and the remarks. Prices are set on Pricing Config."
      />

      {error && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error} <button onClick={load} className="underline font-medium">Retry</button>
        </p>
      )}

      {!draft && !error && <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />}

      {draft && (
        <div className="space-y-8">
          <p className="text-sm text-slate-500">
            {saved?.updatedAt ? (
              <>Last saved {formatDate(saved.updatedAt)}{saved.updatedBy ? ` by ${saved.updatedBy}` : ""}.</>
            ) : (
              <>Factories see the built-in text. Saving here replaces it.</>
            )}
          </p>

          <Section title="Top of the page" hint="The heading and introduction above the plans, and the line at the bottom.">
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <Field label="Heading">
                <input className={inputClass} maxLength={200} value={draft.heading} onChange={(e) => setDraft({ ...draft, heading: e.target.value })} />
              </Field>
              <Field label="Introduction">
                <textarea className={inputClass} rows={3} maxLength={1000} value={draft.intro ?? ""} onChange={(e) => setDraft({ ...draft, intro: e.target.value })} />
              </Field>
              <Field label="Bottom line">
                <input className={inputClass} maxLength={300} value={draft.footer ?? ""} onChange={(e) => setDraft({ ...draft, footer: e.target.value })} />
              </Field>
            </div>
          </Section>

          <Section title="Plan cards" hint="What each plan is called and the points listed on its card.">
            <div className="mb-3 flex flex-wrap gap-2" role="tablist">
              {FACTORY_PLAN_ORDER.map((code) => (
                <button
                  key={code}
                  role="tab"
                  aria-selected={plan === code}
                  onClick={() => setPlan(code)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                    plan === code ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {PLAN_TABS[code]}
                </button>
              ))}
            </div>
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Plan name">
                  <input className={inputClass} maxLength={80} value={draft.plans[plan].title} onChange={(e) => setCopy({ title: e.target.value })} />
                </Field>
                <Field label="Plan name (Chinese)">
                  <input className={inputClass} maxLength={80} value={draft.plans[plan].titleCn ?? ""} onChange={(e) => setCopy({ titleCn: e.target.value })} />
                </Field>
                <Field label="Badge">
                  <input className={inputClass} maxLength={80} value={draft.plans[plan].badge ?? ""} onChange={(e) => setCopy({ badge: e.target.value })} />
                </Field>
                <Field label="Next to the price">
                  <input className={inputClass} maxLength={80} placeholder="/ Year (年费)" value={draft.plans[plan].period ?? ""} onChange={(e) => setCopy({ period: e.target.value })} />
                </Field>
                <Field label="Under the price">
                  <input className={inputClass} maxLength={200} value={draft.plans[plan].priceDetail ?? ""} onChange={(e) => setCopy({ priceDetail: e.target.value })} />
                </Field>
                <Field label="Under the price (Chinese)">
                  <input className={inputClass} maxLength={200} value={draft.plans[plan].priceDetailCn ?? ""} onChange={(e) => setCopy({ priceDetailCn: e.target.value })} />
                </Field>
              </div>
              <PointList
                label="Included"
                addLabel="Add an included point"
                items={draft.plans[plan].features}
                onChange={(features) => setCopy({ features })}
              />
              <PointList
                label="Not included"
                addLabel="Add a not-included point"
                items={draft.plans[plan].notIncluded}
                onChange={(notIncluded) => setCopy({ notIncluded })}
              />
            </div>
          </Section>

          <Section
            title="Comparison table"
            hint='What each plan gets, row by row. Type "Yes" or "No" to show a tick or a dash; anything else shows as written.'
          >
            <div className="space-y-4">
              {draft.matrix.map((section, si) => {
                const setSection = (patch: Partial<typeof section>) =>
                  setDraft({ ...draft, matrix: draft.matrix.map((s, i) => (i === si ? { ...s, ...patch } : s)) });
                const setRow = (ri: number, patch: Partial<FactoryPlanMatrixRow>) =>
                  setSection({ items: section.items.map((r, i) => (i === ri ? { ...r, ...patch } : r)) });
                return (
                  <div key={si} className="rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 rounded-t-xl">
                      <input
                        aria-label={`Section ${si + 1} title`}
                        className={`${inputClass} font-semibold`}
                        maxLength={120}
                        value={section.category}
                        onChange={(e) => setSection({ category: e.target.value })}
                      />
                      <MoveButtons
                        what={`section ${si + 1}`}
                        onUp={si > 0 ? () => setDraft({ ...draft, matrix: move(draft.matrix, si, -1) }) : undefined}
                        onDown={si < draft.matrix.length - 1 ? () => setDraft({ ...draft, matrix: move(draft.matrix, si, 1) }) : undefined}
                        onDelete={() => setDraft({ ...draft, matrix: draft.matrix.filter((_, i) => i !== si) })}
                      />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-sm">
                        <thead>
                          <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                            <th className="px-4 py-2 font-medium">Feature</th>
                            {FACTORY_PLAN_ORDER.map((code) => (
                              <th key={code} className="px-2 py-2 font-medium">{PLAN_TABS[code]}</th>
                            ))}
                            <th className="w-28" />
                          </tr>
                        </thead>
                        <tbody>
                          {section.items.map((row, ri) => (
                            <tr key={ri} className="border-t border-slate-100">
                              <td className="px-4 py-2">
                                <input aria-label={`Row ${ri + 1} feature`} className={inputClass} maxLength={200} value={row.name} onChange={(e) => setRow(ri, { name: e.target.value })} />
                              </td>
                              {FACTORY_PLAN_ORDER.map((code) => (
                                <td key={code} className="px-2 py-2">
                                  <input
                                    aria-label={`Row ${ri + 1} ${PLAN_TABS[code]}`}
                                    className={inputClass}
                                    maxLength={80}
                                    value={row[code] ?? ""}
                                    onChange={(e) => setRow(ri, { [code]: e.target.value })}
                                  />
                                </td>
                              ))}
                              <td className="px-2 py-2">
                                <MoveButtons
                                  what={`row ${ri + 1}`}
                                  onUp={ri > 0 ? () => setSection({ items: move(section.items, ri, -1) }) : undefined}
                                  onDown={ri < section.items.length - 1 ? () => setSection({ items: move(section.items, ri, 1) }) : undefined}
                                  onDelete={() => setSection({ items: section.items.filter((_, i) => i !== ri) })}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="border-t border-slate-100 px-4 py-3">
                      <AddButton
                        label="Add a row"
                        disabled={section.items.length >= PLAN_TEXT_LIMITS.rows}
                        onClick={() => setSection({ items: [...section.items, { name: "", basic: "", premium: "", vip: "", strategic: "" }] })}
                      />
                    </div>
                  </div>
                );
              })}
              <AddButton
                label="Add a section"
                disabled={draft.matrix.length >= PLAN_TEXT_LIMITS.sections}
                onClick={() => setDraft({ ...draft, matrix: [...draft.matrix, { category: "", items: [{ name: "", basic: "", premium: "", vip: "", strategic: "" }] }] })}
              />
            </div>
          </Section>

          <Section title="Important remarks" hint="Numbered terms under the plans, in this order.">
            <div className="space-y-3">
              {draft.remarks.map((remark, i) => {
                const setRemark = (patch: Partial<typeof remark>) =>
                  setDraft({ ...draft, remarks: draft.remarks.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
                return (
                  <div key={i} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
                    <span className="mt-2 w-5 shrink-0 text-sm font-semibold text-slate-400">{i + 1}.</span>
                    <div className="flex-1 space-y-2">
                      <input aria-label={`Remark ${i + 1} title`} placeholder="Title" className={`${inputClass} font-semibold`} maxLength={200} value={remark.title} onChange={(e) => setRemark({ title: e.target.value })} />
                      <textarea aria-label={`Remark ${i + 1} text`} placeholder="Text" className={inputClass} rows={2} maxLength={1000} value={remark.body ?? ""} onChange={(e) => setRemark({ body: e.target.value })} />
                    </div>
                    <MoveButtons
                      what={`remark ${i + 1}`}
                      onUp={i > 0 ? () => setDraft({ ...draft, remarks: move(draft.remarks, i, -1) }) : undefined}
                      onDown={i < draft.remarks.length - 1 ? () => setDraft({ ...draft, remarks: move(draft.remarks, i, 1) }) : undefined}
                      onDelete={() => setDraft({ ...draft, remarks: draft.remarks.filter((_, j) => j !== i) })}
                    />
                  </div>
                );
              })}
              <AddButton
                label="Add a remark"
                disabled={draft.remarks.length >= PLAN_TEXT_LIMITS.remarks}
                onClick={() => setDraft({ ...draft, remarks: [...draft.remarks, { title: "", body: "" }] })}
              />
            </div>
          </Section>
        </div>
      )}

      {draft && (
        <div className="sticky bottom-4 z-20 mt-8 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="mr-auto text-sm">
              {dirty ? <Pill tone="amber">Unsaved changes</Pill> : <span className="text-slate-400">All changes saved</span>}
            </span>
            {saved && (
              <button onClick={() => setConfirmReset(true)} disabled={saving} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                <RotateCcw className="h-4 w-4" /> Use built-in text
              </button>
            )}
            <button onClick={() => setPreviewing(true)} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Eye className="h-4 w-4" /> Preview
            </button>
            <button onClick={save} disabled={saving || !dirty} className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-400 disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
            </button>
          </div>
        </div>
      )}

      {cleaned && (
        <FactoryPricingModal isOpen={previewing} onClose={() => setPreviewing(false)} previewContent={cleaned.content} />
      )}

      <Modal open={confirmReset} onClose={() => !saving && setConfirmReset(false)} title="Use the built-in plan text?">
        <p className="text-sm text-slate-600">
          Factories will see the original plan text again. The text saved here is removed.
        </p>
        <div className="flex justify-end gap-2 pt-5">
          <button onClick={() => setConfirmReset(false)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={reset} disabled={saving} className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-400 disabled:opacity-50">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}Use built-in text
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 mb-3 text-sm text-slate-500">{hint}</p>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function AddButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-orange-600 hover:bg-orange-50 disabled:opacity-40"
    >
      <Plus className="h-4 w-4" /> {label}
    </button>
  );
}

function MoveButtons({ what, onUp, onDown, onDelete }: { what: string; onUp?: () => void; onDown?: () => void; onDelete: () => void }) {
  const icon = "rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button type="button" aria-label={`Move ${what} up`} disabled={!onUp} onClick={onUp} className={icon}>
        <ArrowUp className="h-4 w-4" />
      </button>
      <button type="button" aria-label={`Move ${what} down`} disabled={!onDown} onClick={onDown} className={icon}>
        <ArrowDown className="h-4 w-4" />
      </button>
      <button type="button" aria-label={`Delete ${what}`} onClick={onDelete} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

/** One editable point per line, with reorder and delete. */
function PointList({ label, addLabel, items, onChange }: { label: string; addLabel: string; items: string[]; onChange: (items: string[]) => void }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        {label} <span className="normal-case tracking-normal text-slate-400">({items.length})</span>
      </p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              aria-label={`${label} point ${i + 1}`}
              className={inputClass}
              maxLength={200}
              value={item}
              onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
            />
            <MoveButtons
              what={`${label.toLowerCase()} point ${i + 1}`}
              onUp={i > 0 ? () => onChange(move(items, i, -1)) : undefined}
              onDown={i < items.length - 1 ? () => onChange(move(items, i, 1)) : undefined}
              onDelete={() => onChange(items.filter((_, j) => j !== i))}
            />
          </div>
        ))}
      </div>
      <div className="mt-2">
        <AddButton label={addLabel} disabled={items.length >= PLAN_TEXT_LIMITS.points} onClick={() => onChange([...items, ""])} />
      </div>
    </div>
  );
}
