import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCategories, getCategoryBySlug, getProductsByCategory } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-card";
import { PageTitle } from "@/components/page-title";
import { ProductGridSkeleton } from "@/components/skeletons";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL } from "@/lib/site";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const category = await getCategoryBySlug((await params).slug);
  if (!category) return { title: "Category", robots: { index: false } };
  const description = `Buy ${category.name} online from Online Karyana with home delivery in Musa Khel and the surrounding wandas.`;
  return {
    title: `${category.name}: buy online with home delivery`,
    description,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: { title: `${category.name} | Online Karyana`, description, url: `/category/${category.slug}` },
  };
}

export default function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<ProductGridSkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: { params: Promise<{ slug: string }> }) {
  const category = await getCategoryBySlug((await params).slug);
  if (!category) notFound();
  const products = await getProductsByCategory(category.id);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/category/${category.slug}` },
          ],
        }}
      />
      <PageTitle title={category.name} subtitle={category.name_urdu} backHref="/" backLabel="Home" />
      {products.length === 0 ? (
        <p className="rounded-2xl bg-muted p-6 text-center text-lg">No items in this category yet.</p>
      ) : (
        <ProductGrid products={products} />
      )}
    </>
  );
}
