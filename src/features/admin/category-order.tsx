"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { Category } from "@/entities/category";
import { compareCategories } from "@/features/categories/category-tree";
import { adminData } from "@/shared/api/admin-api";
import { useToast } from "@/features/admin/ui";
import { moveItem } from "./move-item";

type RawCategory = Category & { parent_id?: string | null };

function levelOf(all: Category[], parentId: string) {
  return all.filter((c) => (c.parentId ?? "") === parentId).sort(compareCategories);
}

/**
 * Admin: the buyer-site categories (category strip, Explore menu, RFQ form). Add a main category or a
 * subcategory, delete one (its products move to another category first), and drag them into the
 * order buyers should see. Main categories by default; pick one to work on its subcategories.
 */
export function CategoryOrder() {
  const toast = useToast();
  const [all, setAll] = useState<Category[] | null>(null);
  const [parentId, setParentId] = useState("");
  const [order, setOrder] = useState<Category[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  // The category being deleted; `needsMove` holds the backend's "N products are in this category" message
  const [deleting, setDeleting] = useState<{ category: Category; needsMove?: string; moveTo: string; busy?: boolean } | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetch("/api/proxy/api/v1/categories", { cache: "no-store" })
      .then((r) => r.json())
      .then((body) => {
        const list = (body?.data ?? []) as RawCategory[];
        setAll(list.map((c) => ({ ...c, parentId: c.parentId ?? c.parent_id ?? null })));
      })
      .catch(() => setError("Could not load categories."));
  }, []);

  useEffect(() => { load(); }, [load]);

  const roots = useMemo(() => levelOf(all ?? [], ""), [all]);

  useEffect(() => {
    if (!all) return;
    const level = levelOf(all, parentId);
    setOrder(level);
    setSaved(level.map((c) => c.id));
  }, [all, parentId]);

  const dirty = order.map((c) => c.id).join() !== saved.join();
  const parentName = roots.find((r) => r.id === parentId)?.name;
  const childCount = (id: string) => (all ?? []).filter((c) => c.parentId === id).length;

  const addCategory = async () => {
    const name = newName.trim();
    if (name.length < 2) return toast("error", "Enter a category name (at least 2 characters).");
    setAdding(true);
    try {
      const created = await adminData.createCategory({ name, parentId: parentId || undefined });
      setAll((prev) => [...(prev ?? []), {
        id: created.id, slug: created.slug, name: created.name, listingCount: created.listingCount ?? 0,
        parentId: created.parentId ?? null, icon: (created.icon ?? "other") as Category["icon"],
        displayOrder: created.displayOrder ?? null,
      }]);
      setNewName("");
      toast("success", `"${created.name}" added. Buyers see it within a few minutes.`);
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const deleteCategory = async () => {
    if (!deleting) return;
    const { category, needsMove, moveTo } = deleting;
    if (needsMove && !moveTo) return;
    setDeleting({ ...deleting, busy: true });
    try {
      const result = await adminData.deleteCategory(category.id, needsMove ? moveTo : undefined);
      setAll((prev) => prev?.filter((c) => c.id !== category.id) ?? prev);
      setDeleting(null);
      const moved = result?.movedProducts ?? 0;
      toast("success", `"${category.name}" deleted${moved ? `; ${moved} product${moved === 1 ? "" : "s"} moved` : ""}.`);
    } catch (err) {
      const message = (err as Error).message;
      // Products still use it: ask where they should go, then try again
      if (/products? (is|are) in this category/i.test(message)) setDeleting({ category, needsMove: message, moveTo: "" });
      else { setDeleting(null); toast("error", message); }
    }
  };

  /** Categories the products can move to: every other main category and subcategory, by main category. */
  const moveTargets = useMemo(() => {
    if (!all || !deleting) return [];
    return levelOf(all, "").flatMap((root) => [root, ...levelOf(all, root.id)])
      .filter((c) => c.id !== deleting.category.id);
  }, [all, deleting]);

  const save = async () => {
    setSaving(true);
    try {
      const ids = order.map((c) => c.id);
      await adminData.reorderCategories(ids);
      setAll((prev) => prev?.map((c) => {
        if (ids.includes(c.id)) return { ...c, displayOrder: ids.indexOf(c.id) };
        if ((c.parentId ?? "") === parentId) return { ...c, displayOrder: null };
        return c;
      }) ?? prev);
      toast("success", "Category order saved. Buyers see it within a few minutes.");
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-slate-900">Categories</h3>
          <p className="mt-0.5 text-xs text-slate-500">Add or delete categories, and drag to set the order buyers see. The top one comes first.</p>
        </div>
        <button
          onClick={save}
          disabled={!dirty || saving}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-orange-400 disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save order
        </button>
      </div>

      <label className="mt-3 block text-xs text-slate-600">
        Level
        <select
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          disabled={dirty}
          title={dirty ? "Save or reset this order first" : undefined}
          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900 disabled:opacity-60"
        >
          <option value="">Main categories</option>
          {roots.map((r) => <option key={r.id} value={r.id}>Subcategories of {r.name}</option>)}
        </select>
      </label>

      <form
        onSubmit={(e) => { e.preventDefault(); void addCategory(); }}
        className="mt-3 flex gap-2"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          maxLength={120}
          disabled={!all || dirty || adding}
          placeholder={parentId ? `New subcategory of ${parentName ?? "…"}` : "New main category"}
          aria-label={parentId ? "New subcategory name" : "New main category name"}
          title={dirty ? "Save or reset this order first" : undefined}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!all || dirty || adding || newName.trim().length < 2}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-700 hover:bg-orange-100 disabled:opacity-50"
        >
          {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          {parentId ? "Add subcategory" : "Add category"}
        </button>
      </form>

      {deleting && (
        <div role="alertdialog" aria-label={`Delete ${deleting.category.name}`} className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <p className="font-medium">Delete &ldquo;{deleting.category.name}&rdquo;?</p>
          {deleting.needsMove ? (
            <>
              <p className="mt-1">{deleting.needsMove}</p>
              <select
                value={deleting.moveTo}
                onChange={(e) => setDeleting({ ...deleting, moveTo: e.target.value })}
                aria-label="Move products to"
                className="mt-2 w-full rounded-lg border border-red-200 bg-white px-2 py-1.5 text-sm text-slate-900"
              >
                <option value="">Move the products to…</option>
                {moveTargets.map((c) => (
                  <option key={c.id} value={c.id}>{c.parentId ? `   ${c.name}` : c.name}</option>
                ))}
              </select>
            </>
          ) : (
            <p className="mt-1">It is removed for buyers and factories. This cannot be undone.</p>
          )}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => void deleteCategory()}
              disabled={deleting.busy || (!!deleting.needsMove && !deleting.moveTo)}
              className="flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-500 disabled:opacity-50"
            >
              {deleting.busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {deleting.needsMove ? "Move products and delete" : "Delete"}
            </button>
            <button type="button" onClick={() => setDeleting(null)} className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 text-xs text-red-600">
          {error} <button onClick={load} className="underline">Retry</button>
        </p>
      )}
      {!all && !error && (
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading categories
        </p>
      )}
      {all && order.length === 0 && <p className="mt-3 text-xs text-slate-500">No subcategories here.</p>}

      <ol className="mt-3 max-h-[420px] space-y-1 overflow-y-auto pr-1">
        {order.map((c, i) => (
          <li
            key={c.id}
            draggable
            onDragStart={(e) => { setDragIndex(i); e.dataTransfer.effectAllowed = "move"; }}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragIndex === null || dragIndex === i) return;
              setOrder((prev) => moveItem(prev, dragIndex, i));
              setDragIndex(i);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={`flex cursor-grab items-center gap-2 rounded-lg border px-2 py-1.5 text-sm active:cursor-grabbing ${dragIndex === i ? "border-orange-300 bg-orange-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}
          >
            <GripVertical className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
            <span className="w-5 shrink-0 text-right text-xs tabular-nums text-slate-400">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-slate-900">
              {c.name}
              {!c.parentId && childCount(c.id) > 0 && (
                <span className="ml-1.5 text-xs text-slate-400">{childCount(c.id)} sub</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setOrder((prev) => moveItem(prev, i, i - 1))}
              disabled={i === 0}
              aria-label={`Move ${c.name} up`}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setOrder((prev) => moveItem(prev, i, i + 1))}
              disabled={i === order.length - 1}
              aria-label={`Move ${c.name} down`}
              className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const subs = childCount(c.id);
                if (subs > 0) return toast("error", `"${c.name}" has ${subs} subcategor${subs === 1 ? "y" : "ies"}. Delete or move ${subs === 1 ? "it" : "them"} first.`);
                setDeleting({ category: c, moveTo: "" });
              }}
              disabled={dirty}
              aria-label={`Delete ${c.name}`}
              title={dirty ? "Save or reset this order first" : `Delete ${c.name}`}
              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ol>
      {dirty && all && (
        <button
          onClick={() => setOrder(levelOf(all, parentId))}
          className="mt-2 text-xs text-slate-500 underline hover:text-slate-900"
        >
          Reset
        </button>
      )}
    </section>
  );
}
