import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { BlockSkeleton } from "@/components/skeletons";
import { getCurrentUser, safeNextPath } from "@/lib/auth";
import { getStoreSettings } from "@/lib/catalog";
import { formatPkMobile } from "@/lib/phone";
import { VerifyPhoneForm } from "./verify-phone-form";

export const metadata: Metadata = { title: "Check your number", robots: { index: false } };

export default function VerifyPhonePage({ searchParams }: PageProps<"/verify-phone">) {
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Check your number" />
      <p className="mb-4 text-base text-muted-foreground">
        One-time step, so nobody else can use your number. We send you a code on WhatsApp.
      </p>
      <Suspense fallback={<BlockSkeleton />}>
        <VerifyContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function VerifyContent({ searchParams }: { searchParams: PageProps<"/verify-phone">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.phoneVerified) redirect(next);
  const settings = await getStoreSettings();

  return (
    <VerifyPhoneForm
      next={next}
      phone={user.phone ? formatPkMobile(user.phone) : ""}
      sent={params.sent === "1"}
      supportPhone={settings.support_phone}
    />
  );
}
