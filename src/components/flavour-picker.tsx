import Link from "next/link";
import type { Flavour } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * Flavour chooser on a product page: a photo tile per flavour ("Orange", "Mango", ...).
 * Each flavour is its own product page, so the tiles are plain links; the chosen one is highlighted.
 */
export function FlavourPicker({
  flavours,
  currentId,
  fallbackImage,
}: {
  flavours: Flavour[];
  currentId: string;
  /** Shown for a flavour that has no photo at all. */
  fallbackImage: string | null;
}) {
  if (flavours.length === 0) return null;
  const chosen = flavours.some((f) => f.id === currentId);
  return (
    <section aria-label="Choose a flavour" className="flex flex-col gap-2">
      <p className="text-base font-semibold">
        {chosen ? "Flavour" : "Choose a flavour"}{" "}
        <span lang="ur" dir="rtl" className="font-normal text-muted-foreground">
          · ذائقہ منتخب کریں
        </span>
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {flavours.map((f) => {
          const selected = f.id === currentId;
          const img = f.image_url ?? fallbackImage;
          return (
            <Link
              key={f.id}
              href={`/product/${f.slug}`}
              replace
              scroll={false}
              aria-current={selected ? "true" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border-2 p-1.5 text-center",
                selected ? "border-primary bg-primary/10" : "border-border bg-card",
                !f.in_stock && "opacity-60",
              )}
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" loading="lazy" className="aspect-square w-full rounded-lg bg-muted object-contain" />
              ) : (
                <span className="aspect-square w-full rounded-lg bg-muted" />
              )}
              <span className="text-sm leading-tight font-bold">{f.flavour}</span>
              {f.flavour_urdu && (
                <span lang="ur" dir="rtl" className="text-sm leading-tight text-muted-foreground">
                  {f.flavour_urdu}
                </span>
              )}
              {!f.in_stock && <span className="text-xs text-destructive">Out of stock</span>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
