import Link from "next/link";
import { Camera, ChevronRight, LayoutGrid, Mic, type LucideIcon } from "lucide-react";
import { getAllProducts, getCategories, getFeaturedProducts } from "@/lib/catalog";
import { SearchBox } from "@/components/search-box";
import { ProductGrid } from "@/components/product-card";
import { InstallApp } from "@/components/install-app";
import { JsonLd } from "@/components/json-ld";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} | ${SITE_TAGLINE}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

/** How many items of the full list the home page shows before "See all products". */
const HOME_ALL_COUNT = 20;

export default async function HomePage() {
  const [categories, featured, all] = await Promise.all([getCategories(), getFeaturedProducts(), getAllProducts()]);

  return (
    <div className="flex flex-col gap-5">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "GroceryStore",
              "@id": `${SITE_URL}/#store`,
              name: SITE_NAME,
              url: SITE_URL,
              image: `${SITE_URL}/icon-512.png`,
              logo: `${SITE_URL}/icon-512.png`,
              description: SITE_DESCRIPTION,
              areaServed: { "@type": "Place", name: "Musa Khel and surrounding wandas, Pakistan" },
              address: { "@type": "PostalAddress", addressLocality: "Musa Khel", addressCountry: "PK" },
              currenciesAccepted: "PKR",
              paymentAccepted: "Cash on delivery, JazzCash, Easypaisa, bank transfer",
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_URL}/#website`,
              url: SITE_URL,
              name: SITE_NAME,
              inLanguage: "en",
              publisher: { "@id": `${SITE_URL}/#store` },
              potentialAction: {
                "@type": "SearchAction",
                target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
                "query-input": "required name=search_term_string",
              },
            },
          ],
        }}
      />
      <SearchBox />

      <div className="grid grid-cols-2 gap-3">
        <QuickOrderCard href="/voice-order" icon={Mic} title="Order by voice" text="Say your list" />
        <QuickOrderCard href="/photo-order" icon={Camera} title="Order by photo" text="Send up to 3 photos" />
      </div>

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

/** "Order by voice" / "Order by photo": for customers who would rather not search and tap. */
function QuickOrderCard({ href, icon: Icon, title, text }: { href: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-2xl border-2 border-primary/70 bg-secondary p-2.5 shadow-sm active:opacity-80"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-tight font-bold">{title}</span>
        <span className="block text-xs leading-tight text-muted-foreground">{text}</span>
      </span>
    </Link>
  );
}
