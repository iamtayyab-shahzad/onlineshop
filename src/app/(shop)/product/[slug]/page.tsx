import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAllProductSlugs, getFlavourGroup, getProductBySlug, getSizeGroup } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { AddToCartButton, AmountPicker } from "@/components/add-to-cart-button";
import { SaveProductButton } from "@/components/save-to-monthly";
import { toCartItem } from "@/lib/catalog-item";
import { ProductImage } from "@/components/product-image";
import { SizePicker } from "@/components/size-picker";
import { FlavourPicker } from "@/components/flavour-picker";
import { PageTitle } from "@/components/page-title";
import { BlockSkeleton } from "@/components/skeletons";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Product", robots: { index: false } };
  const title = `${product.name} (${product.unit_label}) price ${formatPrice(product.selling_price)}`;
  const description = (
    product.description?.trim() ||
    `Buy ${product.name} (${product.unit_label}) for ${formatPrice(product.selling_price)} from Online Karyana. Home delivery in Musa Khel and the surrounding wandas.`
  ).slice(0, 200);
  return {
    title,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title,
      description,
      url: `/product/${product.slug}`,
      ...(product.image_url ? { images: [{ url: product.image_url, alt: product.name }] } : {}),
    },
    twitter: { card: product.image_url ? "summary_large_image" : "summary", title, description },
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  const category = product.category;
  const [sizes, flavours] = await Promise.all([getSizeGroup(product), getFlavourGroup(product)]);
  // The main product of a flavour family is only a menu: the customer buys one of its flavours.
  const choose = !product.flavour && flavours.length > 0;

  return (
    <article className="flex flex-col gap-4">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Product",
              name: product.name,
              description: product.description ?? `${product.name} (${product.unit_label})`,
              ...(product.image_url ? { image: [product.image_url] } : {}),
              ...(category ? { category: category.name } : {}),
              sku: product.slug,
              offers: {
                "@type": "Offer",
                url: `${SITE_URL}/product/${product.slug}`,
                priceCurrency: "PKR",
                price: product.selling_price,
                availability: product.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                itemCondition: "https://schema.org/NewCondition",
                seller: { "@type": "Organization", name: SITE_NAME },
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
                ...(category
                  ? [{ "@type": "ListItem", position: 2, name: category.name, item: `${SITE_URL}/category/${category.slug}` }]
                  : []),
                { "@type": "ListItem", position: category ? 3 : 2, name: product.name },
              ],
            },
          ],
        }}
      />
      <PageTitle
        title={product.name}
        subtitle={product.name_urdu}
        backHref={category ? `/category/${category.slug}` : "/"}
        backLabel="Back"
      />
      <ProductImage product={product} priority className="mx-auto aspect-square w-full max-w-sm text-8xl" />
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-base text-muted-foreground">{product.unit_label}</p>
          <p className="text-3xl font-bold">{formatPrice(product.selling_price)}</p>
        </div>
      </div>
      {flavours.length > 0 ? (
        <FlavourPicker flavours={flavours} currentId={product.id} fallbackImage={product.flavour ? null : product.image_url} />
      ) : (
        <SizePicker sizes={sizes} currentId={product.id} />
      )}
      {product.description && <p className="text-lg leading-relaxed">{product.description}</p>}
      {choose ? (
        <p className="rounded-2xl bg-secondary p-4 text-center text-lg font-semibold">
          Choose a flavour above to add it to your cart.
        </p>
      ) : product.purchase_method !== "amount" || !product.in_stock ? (
        <AddToCartButton item={toCartItem(product)} inStock={product.in_stock} size="lg" />
      ) : null}
      {!choose && product.in_stock && product.purchase_method !== "quantity" && product.min_amount != null && (
        <>
          {product.purchase_method === "both" && (
            <p className="text-center text-base font-semibold text-muted-foreground">— or buy by rupees —</p>
          )}
          <AmountPicker item={toCartItem(product)} />
        </>
      )}
      {!choose && product.in_stock && <SaveProductButton item={toCartItem(product)} />}
      <Link
        href="/cart"
        className="flex h-12 items-center justify-center rounded-xl border-2 text-base font-semibold"
      >
        Go to cart
      </Link>
    </article>
  );
}
