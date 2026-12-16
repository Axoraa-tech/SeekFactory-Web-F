import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { postAuthPath } from "@/features/auth/session-cookie";
import { FINISH_SIGNUP_PATH, needsContactDetails } from "@/features/auth/contact-details";
import { FinishSignupForm } from "@/features/auth/finish-signup-form";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("auth.finish.title") };
}

/** Buyers without a phone or a country (Google sign-ups, older accounts) add them here. */
export default async function FinishSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const user = await requireUser(FINISH_SIGNUP_PATH);
  // Only same-site buyer pages; anything else goes home
  const destination = postAuthPath("Buyer", next);
  if (!needsContactDetails(user)) redirect(destination);

  return <FinishSignupForm email={user.email} phone={user.phone} country={user.country} next={destination} />;
}
