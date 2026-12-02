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

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  return { title: product ? `${product.name} (${product.unit_label})` : "Product" };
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
      <PageTitle
        title={product.name}
        subtitle={product.name_urdu}
        backHref={category ? `/category/${category.slug}` : "/"}
        backLabel={category ? category.name : "Home"}
      />
      <ProductImage product={product} className="mx-auto aspect-square w-full max-w-sm text-8xl" />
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
