import type { Metadata } from "next";
import { getAllProducts, getCategories, type ProductWithSizes } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-card";
import { PageTitle } from "@/components/page-title";

export const metadata: Metadata = {
  title: "All products: groceries with home delivery",
  description: "Browse every grocery item at Online Karyana: rice, flour, oil, tea, spices and more. Home delivery in Musa Khel.",
  alternates: { canonical: "/products" },
};

/** Every product in the shop, grouped by category, with a row of category buttons to jump down the list. */
export default async function AllProductsPage() {
  const [categories, products] = await Promise.all([getCategories(), getAllProducts()]);

  const byCategory = new Map<string, ProductWithSizes[]>();
  for (const p of products) {
    const key = p.category?.slug ?? "";
    byCategory.set(key, [...(byCategory.get(key) ?? []), p]);
  }
  const groups = [
    ...categories.map((c) => ({ slug: c.slug, name: c.name, urdu: c.name_urdu, icon: c.icon })),
    { slug: "", name: "Other items", urdu: null, icon: "🛒" },
  ]
    .map((g) => ({ ...g, items: byCategory.get(g.slug) ?? [] }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <PageTitle
        title={`All products (${products.length})`}
        subtitle="تمام اشیاء"
        backHref="/"
        backLabel="Home"
      />

      {groups.length === 0 ? (
        <p className="rounded-2xl bg-muted p-6 text-center text-lg">No items in the shop yet.</p>
      ) : (
        <>
          <nav
            aria-label="Jump to a category"
            className="sticky top-14 z-20 -mx-4 mb-4 border-b bg-background/95 px-4 py-2 backdrop-blur"
          >
            <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {groups.map((g) => (
                <li key={g.slug || "other"} className="shrink-0">
                  <a
                    href={`#cat-${g.slug || "other"}`}
                    className="flex h-10 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-semibold shadow-sm active:bg-secondary"
                  >
                    <span aria-hidden>{g.icon}</span>
                    {g.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-8">
            {groups.map((g) => (
              <section key={g.slug || "other"} id={`cat-${g.slug || "other"}`} className="scroll-mt-32">
                <h2 className="mb-3 flex items-baseline gap-2 text-xl font-bold">
                  <span aria-hidden>{g.icon}</span>
                  {g.name}
                  {g.urdu && (
                    <span lang="ur" dir="rtl" className="text-base font-medium text-muted-foreground">
                      {g.urdu}
                    </span>
                  )}
                </h2>
                <ProductGrid products={g.items} />
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
