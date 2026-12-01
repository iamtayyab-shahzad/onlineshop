import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/page-title";
import { BlockSkeleton } from "@/components/skeletons";
import { QuickOrder } from "../voice-order/quick-order";

export const metadata: Metadata = { title: "Order by photo" };

export default function PhotoOrderPage() {
  return (
    <>
      <PageTitle title="Order by photo" subtitle="تصویر سے آرڈر کریں" backHref="/" backLabel="Home" />
      <p className="mb-4 text-base text-muted-foreground">
        Send up to 3 photos of what you need: the packets, empty boxes, or your written list. You can also add a voice
        message. We will call you to confirm.
      </p>
      <Suspense fallback={<BlockSkeleton />}>
        <QuickOrder mode="photo" />
      </Suspense>
    </>
  );
}
