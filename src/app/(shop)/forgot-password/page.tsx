import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { BlockSkeleton } from "@/components/skeletons";
import { safeNextPath } from "@/lib/auth";
import { getStoreSettings } from "@/lib/catalog";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Forgot password" />
      <Suspense fallback={<BlockSkeleton />}>
        <ForgotContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ForgotContent({ searchParams }: { searchParams: PageProps<"/forgot-password">["searchParams"] }) {
  const next = safeNextPath((await searchParams).next);
  const settings = await getStoreSettings();
  return <ForgotPasswordForm next={next} supportPhone={settings.support_phone} />;
}
