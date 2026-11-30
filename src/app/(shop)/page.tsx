import Link from "next/link";
import { ChevronRight, LayoutGrid, Mic } from "lucide-react";
import { getAllProducts, getCategories, getFeaturedProducts } from "@/lib/catalog";
import { SearchBox } from "@/components/search-box";
import { ProductGrid } from "@/components/product-card";
import { InstallApp } from "@/components/install-app";

/** How many items of the full list the home page shows before "See all products". */
const HOME_ALL_COUNT = 20;

export default async function HomePage() {
  const [categories, featured, all] = await Promise.all([getCategories(), getFeaturedProducts(), getAllProducts()]);

  return (
    <div className="flex flex-col gap-5">
      <SearchBox />

      <Link
        href="/voice-order"
        className="flex items-center gap-3 rounded-2xl border-2 border-primary/70 bg-secondary p-2.5 pl-3 shadow-sm active:opacity-80"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Mic className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base leading-tight font-bold">Order by voice</span>
          <span className="block truncate text-sm text-muted-foreground">Say your list. We call to confirm.</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-primary" aria-hidden />
      </Link>

      <InstallApp place="home" />

      <section aria-labelledby="cat-heading">
        <h2 id="cat-heading" className="mb-3 text-xl font-bold">
          Shop by category
        </h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          <li>
            <Link
              href="/products"
              className="flex h-full min-h-28 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-primary/60 bg-secondary p-2 text-center active:opacity-80"
            >
              <LayoutGrid className="size-9 text-primary" aria-hidden />
              <span className="text-sm leading-tight font-bold text-primary">All items</span>
              <span lang="ur" dir="rtl" className="text-sm leading-tight text-primary/80">
                تمام اشیاء
              </span>
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/category/${c.slug}`}
                className="flex h-full min-h-28 flex-col items-center justify-center gap-1 rounded-2xl border bg-card p-2 text-center shadow-sm active:bg-secondary"
              >
                <span className="text-4xl" aria-hidden>
                  {c.icon}
                </span>
                <span className="text-sm leading-tight font-semibold">{c.name}</span>
                {c.name_urdu && (
                  <span lang="ur" dir="rtl" className="text-sm leading-tight text-muted-foreground">
                    {c.name_urdu}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section aria-labelledby="popular-heading">
          <h2 id="popular-heading" className="mb-3 text-xl font-bold">
            Popular items
          </h2>
          <ProductGrid products={featured} />
        </section>
      )}

      {all.length > 0 && (
        <section aria-labelledby="all-heading">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 id="all-heading" className="text-xl font-bold">
              All products
            </h2>
            <Link href="/products" className="text-base font-semibold text-primary underline-offset-4 active:underline">
              See all ({all.length})
            </Link>
          </div>
          <ProductGrid products={all.slice(0, HOME_ALL_COUNT)} />
          {all.length > HOME_ALL_COUNT && (
            <Link
              href="/products"
              className="mt-4 flex h-14 items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-bold text-primary-foreground shadow-sm active:opacity-80"
            >
              <LayoutGrid className="size-5" aria-hidden />
              See all {all.length} products
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
