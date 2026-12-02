import Link from "next/link";
import type { Flavour, Product, Size } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { ProductImage } from "@/components/product-image";
import { toCartItem } from "@/lib/catalog-item";

export { toCartItem };

type CardProduct = Product & { sizes?: Size[]; flavours?: Flavour[] };

export function ProductCard({ product }: { product: CardProduct }) {
  const sizes = product.sizes ?? [];
  const flavours = product.flavours ?? [];
  if (flavours.length > 0) {
    const inStock = flavours.some((f) => f.in_stock);
    return (
      <CardShell
        product={product}
        detail={`${flavours.length} ${flavours.length === 1 ? "flavour" : "flavours"}`}
        price={formatPrice(product.selling_price)}
        extra={!inStock ? <p className="text-xs font-semibold text-destructive">Out of stock</p> : null}
        action={<ChooseButton slug={product.slug} label="Flavour" />}
      />
    );
  }
  // The main product is one size itself; with others, show "From Rs X" and ask the customer to choose.
  const hasSizes = sizes.length > 0;
  const all = [{ selling_price: product.selling_price, in_stock: product.in_stock }, ...sizes];
  const available = all.filter((s) => s.in_stock);
  const fromPrice = Math.min(...(available.length > 0 ? available : all).map((s) => s.selling_price));
  return (
    <CardShell
      product={product}
      detail={hasSizes ? `${all.length} sizes` : product.unit_label}
      price={
        <>
          {hasSizes && <span className="text-xs font-medium text-muted-foreground">From </span>}
          {formatPrice(hasSizes ? fromPrice : product.selling_price)}
        </>
      }
      extra={
        !hasSizes && product.purchase_method !== "quantity" && product.min_amount != null ? (
          <p className="text-xs font-medium text-primary">From {formatPrice(product.min_amount)}</p>
        ) : null
      }
      action={
        hasSizes ? (
          <ChooseButton slug={product.slug} label="Size" />
        ) : product.in_stock && product.purchase_method === "both" && product.min_amount != null ? (
          <ChooseButton slug={product.slug} label="Option" />
        ) : (
          <AddToCartButton item={toCartItem(product)} inStock={product.in_stock} size="sm" />
        )
      }
    />
  );
}

/**
 * Compact card: three fit side by side on a phone, so a customer sees about eight products per screen.
 * Names get two lines and the price stays large enough to read at a glance.
 */
function CardShell({
  product,
  detail,
  price,
  extra,
  action,
}: {
  product: CardProduct;
  detail: string;
  price: React.ReactNode;
  extra: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border bg-card p-1.5 shadow-xs">
      <Link href={`/product/${product.slug}`} className="flex min-w-0 flex-1 flex-col gap-1">
        <ProductImage product={product} className="aspect-square w-full rounded-lg text-4xl" />
        <div className="min-w-0 flex-1 px-0.5">
          <p className="line-clamp-2 text-sm leading-tight font-semibold">{product.name}</p>
          {product.name_urdu && (
            <p className="truncate text-xs leading-snug text-muted-foreground" lang="ur" dir="rtl">
              {product.name_urdu}
            </p>
          )}
          <p className="truncate text-xs text-muted-foreground">{detail}</p>
        </div>
        <div className="px-0.5">
          <p className="text-base leading-tight font-bold">{price}</p>
          {extra}
        </div>
      </Link>
      {action}
    </div>
  );
}

function ChooseButton({ slug, label }: { slug: string; label: string }) {
  return (
    <Link
      href={`/product/${slug}`}
      className="flex h-10 items-center justify-center rounded-xl bg-primary px-1 text-sm font-semibold text-primary-foreground active:bg-primary/85"
    >
      Choose {label.toLowerCase()}
    </Link>
  );
}

export function ProductGrid({ products }: { products: CardProduct[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
