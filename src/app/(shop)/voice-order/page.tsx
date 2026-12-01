import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { BlockSkeleton } from "@/components/skeletons";
import { QuickOrder } from "./quick-order";

export const metadata: Metadata = { title: "Order by voice" };

export default function VoiceOrderPage() {
  return (
    <>
      <PageTitle title="Order by voice" subtitle="آواز سے آرڈر کریں" backHref="/" backLabel="Home" />
      <p className="mb-4 text-base text-muted-foreground">
        Just say what you need, for example: “2 kg potatoes, 1 dozen eggs, 1 packet milk”. You can also add photos. We
        will call you to confirm.
      </p>
      <Suspense fallback={<BlockSkeleton />}>
        <QuickOrder mode="voice" />
      </Suspense>
    </>
  );
}
