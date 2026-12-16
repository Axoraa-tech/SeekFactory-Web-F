"use client";

import { formatPriceRange } from "@/shared/lib/price-range";
import { SupplierName } from "@/features/subscription";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PackageSearch, PackageX, RotateCw, ShieldCheck, ShoppingCart, Shuffle, Zap, FileText, Pause, Play, Repeat2, ThumbsUp, MessageCircle, BarChart2, Bookmark } from "lucide-react";
import { useRequireSignIn } from "@/features/engagement/use-engagement";
import { getApi } from "@/shared/api";
import { ApiError } from "@/shared/api/http-api";
import { useCatalogSnapshot } from "@/features/feed/catalog-snapshot-provider";
import { formatCount } from "@/shared/lib/format";
import { usePhotoPanelMotion } from "@/hooks/use-photo-panel-motion";
import { useProductShare } from "@/features/engagement/use-product-share";
import { ProductImageCarousel } from "@/components/products/product-image-carousel";
import { SupplierLockOverlay } from "@/components/reels/supplier-lock-overlay";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { AddToCartModal } from "@/features/orders/add-to-cart-modal";
import { CommentsModalLazy } from "@/components/reels/comments-modal-lazy";
import type { useRecommendedProducts } from "@/features/feed/use-recommended-products";
import { useRegionalSettings } from "@/shared/i18n/regional-context";
import { minimumOrderQuantity } from "@/shared/lib/quantity";
import { cn } from "@/shared/lib/cn";
import type { Product } from "@/entities/product";
import type { RecommendedFactory } from "@/shared/api/contracts";
import { mediaThumb } from "@/shared/api/http-api";

type Props = {
  /**
   * "column" — the feed's right-hand column (≥1024px): cards one below the other, scrolling inside
   *            the column, which ends where the seek card ends.
   * "strip"  — smaller screens: the same cards in one horizontal swipe row.
   */
  variant: "column" | "strip";
  /** From useRecommendedProducts, shared by both variants so the products load once. */
  recommended: ReturnType<typeof useRecommendedProducts>;
};

/**
 * Random catalog snapshot with stable client-side pages. No top-60 stopping point.
 */
export function RecommendedProductsPanel({ variant, recommended }: Props) {
  const { t } = useRegionalSettings();
  const { status, data, retry, loadMore, hasMore, total } = recommended;
  const products = data?.products ?? [];
  const motion = usePhotoPanelMotion(variant === "strip", products.length, hasMore);
  const [listEl, setListEl] = useState<HTMLDivElement | null>(null);
  const setListRef = useCallback((el: HTMLDivElement | null) => {
    motion.ref.current = el;
    setListEl(el);
  }, [motion.ref]);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  useEffect(() => {
    if (!listEl) return;
    const measure = () => setScrollbarWidth(listEl.offsetWidth - listEl.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;  // test environments
    const observer = new ResizeObserver(measure);
    observer.observe(listEl);
    return () => observer.disconnect();
  }, [listEl, products.length]);
  const motionControl = products.length > 1 ? (
    <button type="button" onClick={motion.togglePaused} aria-pressed={motion.paused}
      aria-label={t(motion.paused ? "showcase.single.resumePhotos" : "showcase.single.pausePhotos")}
      className="sf-btn-toggle ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-ink-muted hover:text-brand-orange">
      {motion.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
    </button>
  ) : null;
  const factories = new Map((data?.manufacturers ?? []).map((m) => [m.id, m]));
  const title = t("common.seeksProducts");
  const TitleIcon = Shuffle;
  const pagination = status === "ready" && products.length > 0 ? (
    <div className="shrink-0 space-y-2 p-2 text-center" aria-live="polite">
      <p className="text-[11px] text-ink-muted">{t("showcase.single.catalogProgress", { count: products.length, total })}</p>
      {hasMore ? (
        <button type="button" onClick={loadMore} className="sf-btn-soft inline-flex h-10 items-center justify-center rounded-xl border border-brand-orange/30 bg-brand-orange-soft px-4 text-sm font-semibold text-brand-orange">
          {t("showcase.single.loadMoreProducts")}
        </button>
      ) : <p className="text-[11px] text-ink-muted">{t("showcase.single.catalogComplete")}</p>}
    </div>
  ) : null;

  const body =
    products.length > 0 ? (
      products.map((p, i) => (
        <RecommendedProductCard
          key={p.id}
          product={p}
          factory={factories.get(p.manufacturerId)}
          index={i}
          compact={variant === "strip"}
          photosMoving={!motion.paused}
        />
      ))
    ) : status === "loading" ? (
      <>
        <CardSkeleton compact={variant === "strip"} />
        <CardSkeleton compact={variant === "strip"} />
      </>
    ) : (
      <div className="flex w-full flex-col items-center justify-center rounded-xl bg-slate-50 px-4 py-10 text-center text-xs text-ink-muted">
        <PackageSearch className="mb-2 h-6 w-6 text-slate-300" />
        {status === "error" ? t("showcase.single.couldNotLoadProducts") : t("showcase.single.noProductsYet")}
        {status === "error" && (
          <button
            type="button"
            onClick={retry}
            className="sf-btn-soft mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-canvas"
          >
            <RotateCw className="h-3.5 w-3.5" />
            {t("showcase.single.tryAgain")}
          </button>
        )}
      </div>
    );

  if (variant === "strip") {
    return (
      <section aria-label={title}>
        <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
            <TitleIcon className="h-4 w-4 text-brand-orange" />
            {title}
          </h2>
          {motionControl}
          <Link href="/explore" className="shrink-0 text-xs font-semibold text-brand-orange hover:underline">
            {t("showcase.single.viewAllProducts")}
          </Link>
        </div>
        <div ref={motion.ref} className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-none">{body}{pagination}</div>
      </section>
    );
  }

  return (
    // data-lock-fill: while the page is locked to the window this column is stretched to its bottom,
    // like the left menu, so it ends level with the seek card. Laid out like the seek column: a
    // header card on top and the product cards scrolling below it, the scrollbar outside the cards.
    <section data-lock-fill aria-label={title} className="flex max-h-[calc(100vh-156px)] flex-col gap-2">
      <div className="shrink-0" style={{ paddingRight: 4 + scrollbarWidth }}>
      {/* Titled and sized like the "Seeks Videos" bar beside it, so the two columns read as a pair */}
      <header className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-2.5 shadow-card lg:py-0.5">
        <h2 className="flex min-w-0 items-center gap-1.5 text-xl font-bold text-slate-900">
          <span className="truncate">{title}</span>
          <span className="flex h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
        </h2>
        {motionControl}
      </header>
      </div>

      {/* overscroll-contain: the wheel scrolls only the products, never the seeks or the page */}
      <div
        ref={setListRef}
        data-prevent-seek-wheel
        className="scrollbar-subtle min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1"
      >
        {body}
        {pagination}
      </div>
    </section>
  );
}

/** One icon button in a product card's action row. */
const ACTION = "sf-btn-toggle flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-ink-muted transition hover:bg-white hover:text-brand-blue disabled:opacity-50";

/** Explore-style product card with its own Add to cart / Buy now. */
function RecommendedProductCard({
  product: p,
  factory,
  index,
  compact,
  photosMoving,
}: {
  product: Product;
  factory?: RecommendedFactory;
  index: number;
  compact: boolean;
  /** Photos slide by themselves (only while the card is on screen); off when the panel is paused. */
  photosMoving: boolean;
}) {
  const { t, formatPrice, translateUnit } = useRegionalSettings();
  const router = useRouter();
  const [cartOpen, setCartOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  // Comments and replies posted here, on top of the count the catalog sent
  const [commentsAdded, setCommentsAdded] = useState(0);
  const sharing = useProductShare(p.slug, p.name);
  const { productLikes } = useCatalogSnapshot();
  const like = productLikes.getState(p);
  const requireSignIn = useRequireSignIn();
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const saved = savedOverride ?? Boolean(p.savedByMe);
  const toggleSave = async () => {
    setSavedOverride(!saved);
    try {
      setSavedOverride((await getApi().products.toggleSave(p.id)).saved);
    } catch (err) {
      setSavedOverride(saved);
      if (err instanceof ApiError && err.status === 401) requireSignIn();
    }
  };
  const href = `/products/${p.slug}`;
  const images = p.imageUrls?.length ? p.imageUrls : [p.imageUrl];
  const hasPrice = p.priceInr > 0;
  const outOfStock = p.stockStatus === "OUT_OF_STOCK";

  return (
    <article
      data-photo-interaction={cartOpen || commentsOpen || sharing.pending || like.pending || undefined}
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white transition-all hover:border-brand-orange/40 hover:shadow-md",
        compact && "w-64 shrink-0 snap-start",
      )}
    >
      <Link prefetch={false} href={href} className="relative block aspect-[16/10] w-full overflow-hidden bg-neutral-100">
        {/* Arrows and dots move the photos; only a plain click opens the product */}
        {/* Same pace as the product cards in the seek column; only cards at least half on screen move */}
        <ProductImageCarousel images={images} alt={p.name} index={index} autoplay={photosMoving} intervalMs={3500} />
        {factory?.verified && (
          <span className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            {t("explore.verifiedOem")}
          </span>
        )}
        {(outOfStock || p.stockStatus === "LOW_STOCK") && (
          <span
            className={cn(
              "absolute right-2 top-2 z-10 rounded-full px-2 py-0.5 text-[10px] font-bold text-white",
              outOfStock ? "bg-rose-600/90" : "bg-amber-500/90",
            )}
          >
            {outOfStock ? t("stock.outOfStock") : t("stock.lowStock")}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        {/* Same icons as a seek: comments, share, like, views, save (icons only, no labels) */}
        <div className="flex items-center justify-between rounded-xl bg-canvas/60 p-0.5 text-xs">
          <button type="button" onClick={(event) => { event.stopPropagation(); setCommentsOpen(true); }}
            aria-label={t("seek.rail.openComments")} title={t("seek.rail.openComments")}
            className={ACTION}>
            <MessageCircle className="h-4 w-4" />
            {p.commentsCount !== undefined && <span className="text-[11px] tabular-nums">{formatCount(p.commentsCount + commentsAdded)}</span>}
          </button>
          <button type="button" disabled={sharing.pending} onClick={(event) => { event.stopPropagation(); void sharing.share(); }}
            aria-label={t("showcase.single.shareProduct")}
            title={sharing.status === "shared" ? t("showcase.single.productShared") : sharing.status === "error" ? t("showcase.single.productShareFailed") : t("showcase.single.shareProduct")}
            className={cn(ACTION, sharing.status === "shared" && "text-brand-blue")}>
            <Repeat2 className="h-4 w-4" />
          </button>
          <button type="button" disabled={like.pending || like.likes === undefined}
            onClick={(event) => { event.stopPropagation(); void productLikes.toggleLike(p); }}
            aria-pressed={like.liked} aria-label={t(like.liked ? "showcase.single.unlikeProduct" : "showcase.single.likeProduct")}
            title={t(like.likes === undefined ? "showcase.single.productLikesUnavailable" : like.liked ? "showcase.single.unlikeProduct" : "showcase.single.likeProduct")}
            className={cn(ACTION, like.liked && "text-brand-blue")}>
            <ThumbsUp className={cn("h-4 w-4", like.liked && "fill-brand-blue")} />
            {like.likes !== undefined && <span className="text-[11px] tabular-nums">{formatCount(like.likes)}</span>}
          </button>
          {p.viewsCount !== undefined && (
            <span title={t("seek.viewCount", { count: formatCount(p.viewsCount) })}
              className="flex flex-1 cursor-default items-center justify-center gap-1 py-1.5 text-neutral-500">
              <BarChart2 className="h-4 w-4" />
              <span className="text-[11px] tabular-nums">{formatCount(p.viewsCount)}</span>
            </span>
          )}
          <button type="button" onClick={(event) => { event.stopPropagation(); void toggleSave(); }}
            aria-pressed={saved} aria-label={saved ? t("common.saved") : t("common.save")} title={saved ? t("common.saved") : t("common.save")}
            className={cn(ACTION, saved && "text-brand-blue")}>
            <Bookmark className={cn("h-4 w-4", saved && "fill-brand-blue")} />
          </button>
        </div>
        {like.error && <p role="alert" className="text-[11px] text-rose-600">{t("showcase.single.productLikeFailed")}</p>}
        <Link prefetch={false}
          href={href}
          className="line-clamp-2 text-sm font-bold leading-snug text-ink transition group-hover:text-brand-orange"
          title={p.name}
        >
          {p.name}
        </Link>

        {factory && (
          <SupplierLockOverlay compact className="flex min-w-0">
            <Link prefetch={false} href={`/manufacturers/${factory.slug}`} className="flex min-w-0 items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaThumb(factory.logoUrl, 160)} alt="" loading="lazy" className="h-5 w-5 shrink-0 rounded-md border border-line object-cover" />
              <span className="truncate font-semibold text-slate-700"><SupplierName name={factory.name} /></span>
              {factory.verified && <VerifiedBadge />}
              {factory.country && <span className="shrink-0 text-ink-faint">· {factory.country}</span>}
            </Link>
          </SupplierLockOverlay>
        )}

        {/* One row: price and MOQ on the left, a compact cart button and Buy now on the right */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
          <div className="min-w-0">
            <p className="truncate">
              {hasPrice ? (
                <>
                  <span className="text-base font-extrabold tracking-tight text-slate-900">{formatPriceRange(p.priceInr, p.priceMaxInr, formatPrice)}</span>
                  {p.unit && <span className="text-[11px] font-medium text-ink-muted"> /{translateUnit(p.unit)}</span>}
                </>
              ) : (
                <span className="text-xs font-bold text-slate-700">{t("product.actions.priceOnRequest")}</span>
              )}
            </p>
            {p.moq && (
              <p className="truncate text-[11px] text-slate-500">
                {t("product.actions.minOrder")} <span className="font-semibold text-slate-700">{p.moq}</span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {outOfStock ? (
              <span className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-bold text-rose-700">
                <PackageX className="h-3.5 w-3.5" />
                {t("stock.outOfStock")}
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label={t("common.addToCart")}
                  title={t("common.addToCart")}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm transition-all duration-150 hover:from-amber-600 hover:to-orange-600 active:scale-95"
                >
                  <ShoppingCart className="h-4 w-4" />
                </button>
                {hasPrice ? (
                  <button
                    type="button"
                    onClick={() => router.push(`/checkout?product=${encodeURIComponent(p.slug)}&qty=${minimumOrderQuantity(p.moq)}`)}
                    className="sf-btn-commit inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-gradient-to-r from-rose-600 to-red-600 px-3 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:from-rose-700 hover:to-red-700 active:scale-95"
                  >
                    <Zap className="h-3.5 w-3.5 fill-white/80" />
                    {t("common.buyNow", "Buy Now")}
                  </button>
                ) : (
                  // No listed price: the factory quotes on request
                  <Link
                    href={`/rfq/new?product=${p.slug}`}
                    className="sf-btn-commit inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-brand-orange px-3 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#d85b17] active:scale-95"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {t("product.actions.requestQuote")}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {cartOpen && (
        <AddToCartModal
          productSlug={p.slug}
          productId={p.id}
          productName={p.name}
          priceInr={hasPrice ? p.priceInr : undefined}
          priceMaxInr={hasPrice ? p.priceMaxInr : undefined}
          unit={p.unit}
          moq={p.moq}
          onClose={() => setCartOpen(false)}
        />
      )}
      <CommentsModalLazy
        productId={p.id}
        reelTitle={p.name}
        isOpen={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        onCommentAdded={() => setCommentsAdded((n) => n + 1)}
      />
    </article>
  );
}

function CardSkeleton({ compact }: { compact: boolean }) {
  return (
    <div className={cn("animate-pulse overflow-hidden rounded-2xl border border-neutral-200/80 bg-white", compact && "w-64 shrink-0")}>
      <div className="aspect-[16/10] bg-neutral-100" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-4/5 rounded bg-neutral-100" />
        <div className="h-3 w-1/2 rounded bg-neutral-100" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-5 w-1/3 rounded bg-neutral-100" />
          <div className="h-8 w-28 rounded-lg bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}
