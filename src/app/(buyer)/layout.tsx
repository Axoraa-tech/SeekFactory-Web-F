import { redirect } from "next/navigation";
import { FINISH_SIGNUP_PATH, needsContactDetails } from "@/features/auth/contact-details";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { loadBuyerShellData } from "@/features/shell/load-buyer-shell";

export default async function BuyerLayout({ children }: { children: ReactNode }) {
  const shell = await loadBuyerShellData();
  // Buyers missing a phone or a country (e.g. Google sign-ups) add them before going on
  if (needsContactDetails(shell.user)) redirect(FINISH_SIGNUP_PATH);

  return (
    <AppShell
      user={shell.user}
      categories={shell.categories}
      allCategories={shell.allCategories}
      manufacturers={shell.manufacturers}
      messages={shell.messages}
      messageCount={shell.messageCount}
      notificationCount={shell.notificationCount}
    >
      {children}
    </AppShell>
  );
}