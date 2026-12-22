"use client";

import Link from "next/link";
import { Crown, FileText, LogOut, MapPin, ShieldCheck, Sparkles, ChevronLeft } from "lucide-react";
import { ProfileAvatarEditor } from "./profile-avatar-editor";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { cn } from "@/shared/lib/cn";
import type { BuyerProfile } from "@/entities/user";
import type { MembershipTier, ProfileFormData } from "./profile-types";
import { useTranslations } from "next-intl";
import { customPlanName, useBuyerPlan } from "@/features/subscription";

type Props = {
  user: BuyerProfile;
  formData: ProfileFormData;
  currentTier: MembershipTier;
  rfqCount: number;
  savedCount: number;
  followingCount: number;
  isLoggingOut: boolean;
  onOpenPremium: () => void;
  onLogout: () => void;
};

function tierLabel(tier: MembershipTier) {
  if (tier === "enterprise") return "profile.hero.tier.enterprise";
  if (tier === "pro") return "profile.hero.tier.pro";
  return "profile.hero.tier.standard";
}

export function ProfileHero({
  user,
  formData,
  currentTier,
  rfqCount,
  savedCount,
  followingCount,
  isLoggingOut,
  onOpenPremium,
  onLogout,
}: Props) {
  const t = useTranslations();
  const { plans } = useBuyerPlan();
  return (
    <section className="glass-panel-liquid glass-fade-in overflow-hidden">
      {/* Cover banner */}
      <div className="relative h-32 sm:h-40 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-blue-soft via-[#f0f6ff] to-brand-orange-soft" />
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 40%, rgba(26,115,232,0.28), transparent 42%), radial-gradient(circle at 82% 20%, rgba(242,107,33,0.22), transparent 38%), linear-gradient(135deg, rgba(255,255,255,0.45), transparent 55%)",
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/80 to-transparent" />

        <div className="absolute right-4 top-4 hidden sm:flex items-center gap-2">
          <Link
            href="/"
            className="sf-btn-nav flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold text-white bg-brand-orange hover:bg-[#d85b17] transition-all shadow-xs active:scale-95"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {t("nav.home")}
          </Link>

          <div className="flex items-center gap-1.5 rounded-full glass-liquid-item px-3 py-1 text-[11px] font-semibold text-brand-blue border border-blue-200/50 bg-white/80 backdrop-blur-sm shadow-2xs">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-blue" />
            {t("profile.hero.tradeAssuranceBuyer")}
          </div>
        </div>
        
      </div>

      {/* Identity block */}
      <div className="relative px-4 sm:px-6 pb-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-3 sm:gap-4 min-w-0 -mt-10 sm:-mt-12">
            <ProfileAvatarEditor
              avatarUrl={user.avatarUrl}
              name={formData.name}
              size={104}
              className="ring-4 ring-white shadow-glass object-cover"
            />

            <div className="min-w-0 pb-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight truncate">
                  {formData.name}
                </h1>
                <VerifiedBadge className="h-4 w-4 shrink-0" />
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border",
                    currentTier === "enterprise"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : currentTier === "pro"
                        ? "bg-brand-orange-soft text-brand-orange border-orange-200"
                        : "bg-brand-blue-soft text-brand-blue border-blue-200"
                  )}
                >
                  <Sparkles className="h-3 w-3" />
                  {customPlanName(plans, currentTier) ?? t(tierLabel(currentTier))}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-ink-muted font-medium truncate">
                {[formData.companyName, formData.industry].filter(Boolean).join(" · ")}
              </p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-faint">
                {formData.country && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {formData.country}
                  </span>
                )}
                {user.memberSince && (
                  <>
                    {formData.country && <span>·</span>}
                    <span>{t("profile.hero.memberSince")} {new Date(user.memberSince).getFullYear()}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Pill actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 pb-1">
            <Link
              href="/rfq/new"
              className="sf-btn-commit inline-flex items-center gap-1.5 rounded-full bg-brand-blue px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-blue-dark transition active:scale-[0.98]"
            >
              <FileText className="h-3.5 w-3.5" />
              {t("nav.postRfq")}
            </Link>
            <button
              type="button"
              onClick={onOpenPremium}
              className="sf-btn-nav glass-liquid-item inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-brand-orange"
            >
              <Crown className="h-3.5 w-3.5" />
              {t("profile.hero.membership")}
            </button>
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={onLogout}
              className="sf-btn-danger glass-liquid-item inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-ink-muted hover:text-red-600 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isLoggingOut ? t("userMenu.signingOut") : t("userMenu.signOut")}
            </button>
          </div>
        </div>

        {/* Stat chips */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="glass-liquid-item px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{t("profile.hero.activeRfqs")}</p>
            <p className="mt-0.5 text-sm font-extrabold text-ink">{rfqCount} {t("profile.hero.requests")}</p>
          </div>
          <div className="glass-liquid-item px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{t("profile.hero.savedWishlist")}</p>
            <p className="mt-0.5 text-sm font-extrabold text-ink">{savedCount} {savedCount === 1 ? t("profile.hero.item") : t("profile.hero.items")}</p>
          </div>
          <div className="glass-liquid-item px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{t("profile.hero.followingPlants")}</p>
            <p className="mt-0.5 text-sm font-extrabold text-ink">{followingCount} {t("profile.hero.factories")}</p>
          </div>
          <div className="glass-liquid-item px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{t("profile.hero.escrow")}</p>
            <p className="mt-0.5 text-sm font-extrabold text-ink-faint">{t("profile.hero.n100Active")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
