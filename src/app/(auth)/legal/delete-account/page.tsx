import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { COMPANY } from "@/shared/config/company";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("meta.deleteAccount.title") };
}

const linkClass = "font-semibold text-brand-blue hover:underline";

/**
 * Public page (no sign-in) explaining how to delete an account and what happens to the data.
 * Google Play requires a web link like this for account deletion requests.
 */
export default function DeleteAccountPage() {
  const t = useTranslations();
  return (
    <Card className="max-w-2xl p-6">
      <PageHeader title={t("legal.deleteAccount.title")} description={t("legal.deleteAccount.description")} />
      <div className="space-y-5 text-sm leading-relaxed text-ink-muted">
        <Section title={t("legal.deleteAccount.appTitle")}>
          <p>{t("legal.deleteAccount.appBody")}</p>
        </Section>
        <Section title={t("legal.deleteAccount.webTitle")}>
          <p>
            {t.rich("legal.deleteAccount.webBody", {
              profile: (chunks) => <Link href="/profile" className={linkClass}>{chunks}</Link>,
              hub: (chunks) => <Link href="/factory?tab=profile" className={linkClass}>{chunks}</Link>,
            })}
          </p>
        </Section>
        <Section title={t("legal.deleteAccount.confirmTitle")}>
          <p>{t("legal.deleteAccount.confirmBody")}</p>
        </Section>
        <Section title={t("legal.deleteAccount.emailTitle")}>
          <p>
            {t.rich("legal.deleteAccount.emailBody", {
              email: COMPANY.email,
              mail: (chunks) => <a href={`mailto:${COMPANY.email}`} className={`${linkClass} break-all`}>{chunks}</a>,
            })}
          </p>
        </Section>
        <Section title={t("legal.deleteAccount.deletedTitle")}>
          <ul className="list-disc space-y-1 ps-5">
            <li>{t("legal.deleteAccount.deleted1")}</li>
            <li>{t("legal.deleteAccount.deleted2")}</li>
            <li>{t("legal.deleteAccount.deleted3")}</li>
            <li>{t("legal.deleteAccount.deleted4")}</li>
          </ul>
        </Section>
        <Section title={t("legal.deleteAccount.keptTitle")}>
          <p>{t("legal.deleteAccount.keptBody")}</p>
        </Section>
        <p className="font-semibold text-ink">{t("legal.deleteAccount.permanent")}</p>
      </div>
    </Card>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h2 className="text-base font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}
