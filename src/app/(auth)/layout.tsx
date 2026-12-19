import type { ReactNode } from "react";
import Link from "next/link";
import { LanguageCurrencyDropdown } from "@/components/layout/language-currency-dropdown";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useTranslations } from "next-intl";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations();
  return (
    <div className="site-canvas flex min-h-screen flex-col">
      {/* The logo takes visitors back to the home page from sign-in, join and the other account pages */}
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <Link
          href="/"
          aria-label={t("layout.topNav.seekfactoryHome")}
          title={t("layout.topNav.seekfactoryHome")}
          className="group flex shrink-0 items-center py-1"
        >
          <BrandLogo
            priority
            className="h-9 sm:h-12 md:h-14 w-auto max-w-[160px] sm:max-w-[220px] md:max-w-[280px] object-contain object-left transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </Link>
        <LanguageCurrencyDropdown align="right" />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">{children}</main>
      <footer className="flex flex-wrap justify-center gap-x-4 gap-y-1 px-4 py-6 text-xs text-ink-muted">
        <Link href="/explore">{t("layout.footer.about")}</Link>
        <Link href="/legal/terms">{t("layout.footer.userAgreement")}</Link>
        <Link href="/legal/privacy">{t("layout.footer.privacyPolicy")}</Link>
        <Link href="/legal/cookies">{t("layout.footer.cookiePolicy")}</Link>
        <Link href="/legal/delete-account">{t("layout.footer.deleteAccount")}</Link>
      </footer>
    </div>
  );
}
