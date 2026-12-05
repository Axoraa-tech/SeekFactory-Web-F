"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { ImageIcon, Video } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar } from "@/components/ui/avatar";
import { getApi } from "@/shared/api";
import type { Category } from "@/entities/category";
import type { NewFactoryProduct, NewFactorySeek } from "@/shared/api/contracts";
import { createProductAction, createSeekAction } from "../actions";
import type { LinkableProduct } from "./seek-composer-modal";
import { OPEN_COMPOSER_EVENT, type ComposerMode } from "./events";
import { seekPostingBlock, type SeekPostingBlock } from "../approval/seek-posting";
import { SeekApprovalNotice } from "../approval/seek-approval-notice";

// Only opened on demand: keep the modals' code out of the home feed's first load
const SeekComposerModal = dynamic(() => import("./seek-composer-modal").then((m) => m.SeekComposerModal), { ssr: false });
const AddProductModal = dynamic(() => import("../components/add-product-modal").then((m) => m.AddProductModal), {
  ssr: false,
});

type Props = {
  author: { name: string; avatarUrl: string };
  categories: Category[];
};

/** LinkedIn-style "Start a post" card on the marketplace feed (manufacturers only). */
export function FeedPostComposer({ author, categories }: Props) {
  const t = useTranslations();
  const router = useRouter();
  const [seekOpen, setSeekOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [products, setProducts] = useState<LinkableProduct[] | null>(null);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  // Pending or rejected factories cannot post videos: shown instead of the composer
  const [seekBlock, setSeekBlock] = useState<SeekPostingBlock | null>(null);
  const [showSeekBlock, setShowSeekBlock] = useState(false);

  useEffect(() => {
    let live = true;
    getApi()
      .factory.getVerification()
      .then((v) => { if (live) setSeekBlock(seekPostingBlock(v)); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  const loadProducts = useCallback(() => {
    if (products) return;
    getApi()
      .factory.getProducts()
      .then((list) => setProducts(list.map((p) => ({ id: p.id, name: p.name, imageUrl: p.imageUrl }))))
      .catch(() => setProducts([]));
  }, [products]);

  const open = useCallback(
    (mode: ComposerMode) => {
      if (mode === "seek" && seekBlock) {
        setShowSeekBlock(true);
      } else if (mode === "seek") {
        loadProducts();
        setSeekOpen(true);
      } else {
        setProductOpen(true);
      }
    },
    [loadProducts, seekBlock],
  );

  useEffect(() => {
    const onOpen = (e: Event) => open(((e as CustomEvent).detail as ComposerMode) ?? "seek");
    window.addEventListener(OPEN_COMPOSER_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COMPOSER_EVENT, onOpen);
  }, [open]);

  async function publishSeek(seek: NewFactorySeek) {
    const result = await createSeekAction(seek);
    if (!result.ok) throw new Error(result.error);
    router.refresh();
  }

  async function createProduct(input: NewFactoryProduct) {
    const result = await createProductAction(input);
    if (!result.ok) throw new Error(result.error);
    const created = result.data;
    setProducts((prev) => [{ id: created.id, name: created.name, imageUrl: created.imageUrl }, ...(prev ?? [])]);
    // Opened from the seek composer: link the new product there
    if (seekOpen) setCreatedProductId(created.id);
    else router.refresh();
  }

  return (
    <>
      {/* One slim row from md up so the seeks below keep their height; phones stack the two actions underneath */}
      <div data-post-composer className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 shadow-2xs md:flex-row md:items-center md:gap-3 md:px-4 md:py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar src={author.avatarUrl} alt={author.name} size={36} className="shrink-0" />
          <button
            type="button"
            onClick={() => open("seek")}
            className="sf-btn-commit flex h-10 min-w-0 flex-1 items-center rounded-full border border-slate-300 px-4 text-left text-sm font-semibold text-ink-muted transition hover:bg-canvas"
          >
            <span className="truncate">{t("seller.composer.startAPost")}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 md:flex md:shrink-0 md:gap-1">
          <button
            type="button"
            onClick={() => open("seek")}
            className="sf-btn-soft flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-ink-muted transition hover:bg-canvas"
          >
            <Video className="h-5 w-5 text-emerald-600" />
            {t("seller.composer.video")}
          </button>
          <button
            type="button"
            onClick={() => open("product")}
            className="sf-btn-soft flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-ink-muted transition hover:bg-canvas"
          >
            <ImageIcon className="h-5 w-5 text-brand-blue" />
            {t("seller.composer.photo")}
          </button>
        </div>
      </div>

      {showSeekBlock && seekBlock && (
        <div className="mt-2">
          <SeekApprovalNotice block={seekBlock} onClose={() => setShowSeekBlock(false)} />
        </div>
      )}

      {seekOpen && (
        <SeekComposerModal
          author={author}
          products={products ?? []}
          categories={categories}
          onClose={() => {
            setSeekOpen(false);
            setCreatedProductId(null);
          }}
          onPublish={publishSeek}
          onCreateProduct={() => setProductOpen(true)}
          newlyCreatedProductId={createdProductId}
          suspended={productOpen}
        />
      )}

      {productOpen && (
        <AddProductModal isOpen categories={categories} onClose={() => setProductOpen(false)} onSubmit={createProduct} />
      )}
    </>
  );
}
