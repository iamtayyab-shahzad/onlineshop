import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminDb } from "@/lib/auth";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Card, Check, Input, LinkButton } from "@/components/admin/admin-ui";
import { ImageUploader } from "@/components/admin/image-uploader";
import { addFlavour, deleteProduct, saveFlavour } from "@/app/admin/_actions/catalog";
import { removeMainPhoto, revertToMainPhoto } from "@/app/admin/_actions/images";
import { ImageTile, publicImageUrl } from "../../images/image-tile";
import { ProductForm } from "../product-form";
import { isUuid } from "@/lib/admin-types";
import { formatPrice } from "@/lib/format";
import Link from "next/link";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; q?: string; cat?: string; from?: string }>;
}) {
  const [{ id }, { created, q, cat, from }] = await Promise.all([params, searchParams]);
  // The products list's search / category, so "← Back" returns to the same list and row.
  const listQs = new URLSearchParams();
  if (q) listQs.set("q", q.slice(0, 80));
  if (cat && isUuid(cat)) listQs.set("cat", cat);
  const listHref = `/admin/products${listQs.size ? `?${listQs}` : ""}`;
  if (!isUuid(id)) notFound();
  const { supabase } = await adminDb();
  const [{ data: p }, { data: cost }, { data: images }, { data: cats }, { data: units }, { data: sizes }, { data: mains }, { data: extraCats }] =
    await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("product_costs").select("supplier_price").eq("product_id", id).maybeSingle(),
    supabase
      .from("product_images")
      .select("id, path, original_name, width, height, product_id")
      .eq("product_id", id)
      .order("sort_order")
      .order("created_at"),
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("units").select("id, name, allow_decimal").order("sort_order"),
    supabase
      .from("products")
      .select("id, name, unit_label, selling_price, is_active, in_stock, flavour, flavour_urdu, image_url")
      .eq("variant_of", id)
      .order("selling_price")
      .order("flavour"),
    supabase.from("products").select("id, name, unit_label, image_url").is("variant_of", null).neq("id", id).order("name").limit(500),
    supabase.from("product_categories").select("category_id").eq("product_id", id),
  ]);
  if (!p) notFound();
  const parent = p.variant_of ? mains?.find((m) => m.id === p.variant_of) : undefined;
  const isFlavour = !!p.flavour;
  const kind = isFlavour ? "flavour" : "size";
  const flavours = (sizes ?? []).filter((z) => z.flavour);
  const realSizes = (sizes ?? []).filter((z) => !z.flavour);
  const hasSizes = realSizes.length > 0;
  const hasFlavours = flavours.length > 0;
  // A size shows its main product's photo until it gets one of its own.
  const usesMainPhoto = !!p.variant_of && !!parent?.image_url && p.image_url === parent.image_url;
  const canUseMainPhoto = !!p.variant_of && !!parent?.image_url && !usesMainPhoto;
  // Main photo that is not in this product's own list (a library photo shared with another product).
  const sharedPhoto =
    !!p.image_url && !usesMainPhoto && !(images ?? []).some((img) => publicImageUrl(img.path) === p.image_url);

  return (
    <div className="flex flex-col gap-4">
      <AdminTitle title={p.variant_of && !isFlavour ? `${p.name} (${p.unit_label})` : p.name} backHref={p.variant_of && from !== "list" ? `/admin/products/${p.variant_of}` : listHref}>
        {p.is_active && (
          <LinkButton href={`/product/${p.slug}`} variant="outline">
            View in shop
          </LinkButton>
        )}
      </AdminTitle>
      {created && <p className="rounded-lg bg-primary/10 p-3 font-medium text-primary">Product added. Now add its photos below.</p>}

      <Card title="Photos">
        {usesMainPhoto && (
          <div className="mb-3 flex items-center gap-3 rounded-lg bg-muted p-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={parent!.image_url!} alt="" className="size-16 shrink-0 rounded-lg bg-card object-contain" />
            <p>
              Customers see the <strong>main product&apos;s photo</strong> for this {kind}. To show a different photo,
              upload it below{images?.length ? ` or press “Make main” on one of this ${kind}’s photos` : ""}.
            </p>
          </div>
        )}
        {sharedPhoto && (
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image_url!} alt="" className="size-16 shrink-0 rounded-lg bg-card object-contain" />
            <p className="min-w-48 flex-1">
              <strong>Main photo</strong> (this photo is also used by another product, so it is listed there in the
              library).
            </p>
            <ActionForm
              action={removeMainPhoto}
              submit="Remove from this product"
              danger
              inline
              confirm="Remove this photo from this product? The other product keeps it."
            >
              <input type="hidden" name="product_id" value={p.id} />
            </ActionForm>
          </div>
        )}
        {canUseMainPhoto && (
          <div className="mb-3">
            <ActionForm action={revertToMainPhoto} submit="Use the main product’s photo instead" inline>
              <input type="hidden" name="product_id" value={p.id} />
            </ActionForm>
          </div>
        )}
        {images?.length ? (
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {images.map((img) => (
              <ImageTile key={img.id} image={img} isMain={p.image_url === publicImageUrl(img.path)} />
            ))}
          </div>
        ) : (
          <p className="mb-3 text-sm text-muted-foreground">
            {usesMainPhoto || sharedPhoto
              ? "No photos of its own yet."
              : "No photos yet. Customers see a plain placeholder."}
          </p>
        )}
        <ImageUploader productId={p.id} />
        <p className="mt-2 text-xs text-muted-foreground">
          You can also assign photos already uploaded from the{" "}
          <a href="/admin/images" className="text-primary">
            Images
          </a>{" "}
          page.
        </p>
      </Card>

      {p.variant_of ? (
        <p className="rounded-lg bg-muted p-3 text-sm">
          This is a {kind} of{" "}
          <Link href={`/admin/products/${p.variant_of}`} className="font-semibold text-primary">
            {parent ? parent.name : "its main product"}
          </Link>
          . Customers pick it on the main product&apos;s page.
          {isFlavour && " Its name, price and buying rules always come from the main product, so change those there."}
        </p>
      ) : hasSizes ? null : (
        <Card title="Flavours">
          <p className="mb-3 text-sm text-muted-foreground">
            Same product and same price, different taste (for example Tang: Orange, Mango, Lemon). Each flavour starts
            with this product&apos;s photo; open it to give it its own photo. Customers choose the flavour on the product
            page.
          </p>
          {hasFlavours && (
            <ul className="mb-3 divide-y rounded-lg border">
              {flavours.map((f) => (
                <li key={f.id} className={`flex items-center gap-3 px-3 py-2 ${f.is_active ? "" : "opacity-60"}`}>
                  {f.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.image_url} alt="" className="size-12 shrink-0 rounded-lg bg-muted object-contain" />
                  ) : (
                    <span className="size-12 shrink-0 rounded-lg bg-muted" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {f.flavour}
                      {f.flavour_urdu && (
                        <span lang="ur" dir="rtl" className="ml-2 font-normal text-muted-foreground">
                          {f.flavour_urdu}
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {f.image_url && f.image_url === p.image_url ? "Main product’s photo" : "Own photo"}
                      {!f.in_stock && <span className="ml-2 text-destructive">out of stock</span>}
                      {!f.is_active && <span className="ml-2">hidden</span>}
                    </span>
                  </span>
                  <Link href={`/admin/products/${f.id}`} className="text-sm font-semibold text-primary">
                    Edit / photo
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addFlavour} submit="Add flavour" inline>
            <input type="hidden" name="main_id" value={p.id} />
            <Input label="Flavour" name="flavour" required maxLength={40} placeholder="e.g. Mango" className="w-40" />
            <Input label="In Urdu (optional)" name="flavour_urdu" maxLength={40} dir="rtl" lang="ur" className="w-40" />
          </ActionForm>
        </Card>
      )}

      {!p.variant_of && !hasFlavours && (
        <Card title="Sizes">
          <p className="mb-3 text-sm text-muted-foreground">
            Sell this product in more than one size (for example 1 kg, 500 g and 250 g), each with its own price. Customers
            see the sizes with prices on the product page and choose one. The product above is the first size.
          </p>
          {hasSizes && (
            <ul className="mb-3 divide-y rounded-lg border">
              {realSizes.map((z) => (
                <li key={z.id} className={`flex items-center justify-between gap-3 px-3 py-2 ${z.is_active ? "" : "opacity-60"}`}>
                  <span className="font-semibold">
                    {z.unit_label} <span className="font-normal tabular-nums">· {formatPrice(z.selling_price)}</span>
                    {!z.in_stock && <span className="ml-2 text-xs text-destructive">out of stock</span>}
                    {!z.is_active && <span className="ml-2 text-xs text-muted-foreground">hidden</span>}
                  </span>
                  <Link href={`/admin/products/${z.id}`} className="text-sm font-semibold text-primary">
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <LinkButton href={`/admin/products/new?variant_of=${p.id}`} variant="outline">
            Add a size
          </LinkButton>
        </Card>
      )}

      {isFlavour ? (
        <Card title="Flavour">
          <ActionForm action={saveFlavour} submit="Save">
            <input type="hidden" name="id" value={p.id} />
            <div className="flex flex-wrap gap-3">
              <Input label="Flavour" name="flavour" required maxLength={40} defaultValue={p.flavour ?? ""} className="w-48" />
              <Input
                label="In Urdu (optional)"
                name="flavour_urdu"
                maxLength={40}
                dir="rtl"
                lang="ur"
                defaultValue={p.flavour_urdu ?? ""}
                className="w-48"
              />
            </div>
            <div className="flex flex-wrap gap-x-6">
              <Check label="In stock" name="in_stock" defaultChecked={p.in_stock} />
              <Check label="Show in shop" name="is_active" defaultChecked={p.is_active} />
            </div>
            <p className="text-sm text-muted-foreground">
              Price: <strong className="tabular-nums">{formatPrice(p.selling_price)}</strong> ({p.unit_label}), same as
              the main product.
            </p>
          </ActionForm>
        </Card>
      ) : (
        <ProductForm
          product={p}
          supplierPrice={cost?.supplier_price ?? null}
          categories={cats ?? []}
          units={units ?? []}
          variantOf={p.variant_of}
          extraCategoryIds={(extraCats ?? []).map((c) => c.category_id)}
          mains={
            hasSizes || hasFlavours
              ? undefined
              : (mains ?? []).map((m) => ({ id: m.id, name: `${m.name} (${m.unit_label})` }))
          }
        />
      )}

      <Card title="Delete product" className="border-destructive/40">
        <p className="mb-3 text-sm text-muted-foreground">
          Old orders keep their own copy of the name, quantity and price, so they are not affected. To hide it for a
          while instead, untick “Show in shop”.
        </p>
        <ActionForm
          action={deleteProduct}
          submit="Delete product"
          danger
          confirm={`Delete “${p.name}${p.variant_of && !isFlavour ? ` (${p.unit_label})` : ""}” permanently? This cannot be undone. Its photos stay in the image library.${hasSizes ? " Its sizes stay in the shop as separate products." : ""}${hasFlavours ? " Its flavours stay in the shop as separate products." : ""}`}
        >
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="back" value={listHref} />
        </ActionForm>
      </Card>
    </div>
  );
}
