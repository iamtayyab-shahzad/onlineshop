import { Skeleton } from "@/components/ui/skeleton";

export function ProductGridSkeleton({ count = 9 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="mb-4 h-8 w-48" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} className="h-60 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function BlockSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-3">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
    </div>
  );
}
