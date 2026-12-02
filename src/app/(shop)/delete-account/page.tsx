import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { BlockSkeleton } from "@/components/skeletons";
import { getCurrentUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/catalog";
import { DeleteAccountForm } from "./delete-form";

export const metadata: Metadata = {
  title: "Delete my account",
  description: "How to delete your Online Karyana account and what happens to your data.",
};

export default function DeleteAccountPage() {
  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Delete my account" backHref="/account" backLabel="My account" />
      <section className="mb-5 rounded-2xl border bg-card p-4 text-base">
        <h2 className="mb-2 text-lg font-bold">What will be deleted</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your name, phone number and sign-in</li>
          <li>Your saved addresses and map locations</li>
          <li>Your monthly list</li>
          <li>Your voice messages, order photos and payment screenshots</li>
        </ul>
        <h2 className="mt-4 mb-2 text-lg font-bold">What we keep</h2>
        <p>
          Your past orders stay in our shop records (items and totals only), but your name, phone number, address and
          location are removed from them. Nothing links them to you any more.
        </p>
      </section>
      <Suspense fallback={<BlockSkeleton />}>
        <DeleteContent />
      </Suspense>
    </div>
  );
}

async function DeleteContent() {
  const [user, settings] = await Promise.all([getCurrentUser(), getStoreSettings()]);
  if (!user) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
        <p className="text-base">Sign in with your phone number to delete your account.</p>
        <Link
          href="/login?next=/delete-account"
          className="flex h-14 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          Sign in
        </Link>
        {settings.support_phone && (
          <p className="text-sm text-muted-foreground">
            Cannot sign in? Call us on {settings.support_phone} and we will delete your account for you.
          </p>
        )}
      </div>
    );
  }
  if (user.isAdmin) {
    return <p className="rounded-2xl border bg-card p-4 text-base">You are signed in as the shop admin, so there is no delete button. Customer accounts see it. The admin account cannot be deleted here.</p>;
  }
  return <DeleteAccountForm />;
}
