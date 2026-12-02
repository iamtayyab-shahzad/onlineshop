import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Customer-facing catalog data.
 *
 * SECURITY: every query here selects an explicit list of PUBLIC columns.
 * Supplier prices live in the admin-only `product_costs` table and are never
 * selected here. Do not add `*` selects or joins to cost tables in this file.
 *
 * Results are cached and tagged "catalog"; admin edits call
 * updateTag("catalog") so customers see new prices straight away.
 */

export type Category = {
  id: string;
  name: string;
  name_urdu: string | null;
  slug: string;
  icon: string | null;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  name_urdu: string | null;
  unit_label: string;
  description: string | null;
  image_url: string | null;
  selling_price: number;
  purchase_method: "quantity" | "amount" | "both";
  min_qty: number;
  max_qty: number;
  qty_step: number;
  min_amount: number | null;
  max_amount: number | null;
  in_stock: boolean;
  variant_of: string | null;
  /** Set when this product is one flavour of a main product (e.g. "Mango"); the name already includes it. */
  flavour: string | null;
  flavour_urdu: string | null;
  category: { slug: string; name: string; icon: string | null } | null;
  unit: { name: string; allow_decimal: boolean } | null;
};

/** One size of a main product (e.g. "500 g"), with its own price. */
export type Size = {
  id: string;
  slug: string;
  unit_label: string;
  selling_price: number;
  in_stock: boolean;
};

/** One flavour of a main product (e.g. "Mango"): same price, its own photo (or the main product's). */
export type Flavour = {
  id: string;
  slug: string;
  flavour: string;
  flavour_urdu: string | null;
  image_url: string | null;
  in_stock: boolean;
};

/**
 * A main product together with its active sizes (empty when it has only one size) and its flavours
 * (empty when it has none). A product has sizes or flavours, never both.
 */
export type ProductWithSizes = Product & { sizes: Size[]; flavours: Flavour[] };

export type StoreSettings = {
  store_name: string;
  delivery_fee: number;
  min_order_amount: number;
  support_phone: string | null;
  support_whatsapp: string | null;
  delivery_areas: string | null;
  delivery_hours: string | null;
};

const CATEGORY_COLUMNS = "id, name, name_urdu, slug, icon";
const PRODUCT_COLUMNS =
  "id, slug, name, name_urdu, unit_label, description, image_url, selling_price, purchase_method, min_qty, max_qty, qty_step, min_amount, max_amount, in_stock, variant_of, flavour, flavour_urdu, category:categories!products_category_id_fkey(slug, name, icon), unit:units(name, allow_decimal)";
const SIZE_COLUMNS = "id, slug, unit_label, selling_price, in_stock, variant_of, flavour, flavour_urdu, image_url";

type SizeRow = {
  id: string;
  slug: string;
  unit_label: string;
  selling_price: number;
  in_stock: boolean;
  variant_of: string | null;
  flavour: string | null;
  flavour_urdu: string | null;
  image_url: string | null;
};
const toSize = ({ id, slug, unit_label, selling_price, in_stock }: SizeRow): Size => ({
  id,
  slug,
  unit_label,
  selling_price,
  in_stock,
});
const toFlavour = ({ id, slug, flavour, flavour_urdu, image_url, in_stock }: SizeRow): Flavour => ({
  id,
  slug,
  flavour: flavour ?? "",
  flavour_urdu,
  image_url,
  in_stock,
});
const byFlavourName = (a: Flavour, b: Flavour) => a.flavour.localeCompare(b.flavour);
/** Main products and flavours are listed in the shop; sizes are only picked on their product page. */
const LISTED = "variant_of.is.null,flavour.not.is.null";

function fail(context: string, message: string): never {
  throw new Error(`Could not load ${context}: ${message}`);
}

/** Smallest (cheapest) size first. */
const bySizeOrder = (a: Size, b: Size) => a.selling_price - b.selling_price;

/** Attach each product's active sizes (one extra query for the whole list). */
async function withSizes(products: Product[]): Promise<ProductWithSizes[]> {
  const ids = products.map((p) => p.id);
  if (ids.length === 0) return [];
  const { data, error } = await createPublicClient()
    .from("products")
    .select(SIZE_COLUMNS)
    .in("variant_of", ids)
    .eq("is_active", true);
  if (error) fail("product sizes", error.message);
  const byMain = new Map<string, SizeRow[]>();
  for (const s of data) {
    if (!s.variant_of) continue;
    const list = byMain.get(s.variant_of) ?? [];
    list.push(s);
    byMain.set(s.variant_of, list);
  }
  return products.map((p) => {
    const kids = byMain.get(p.id) ?? [];
    return {
      ...p,
      sizes: kids.filter((k) => !k.flavour).map(toSize).sort(bySizeOrder),
      flavours: kids.filter((k) => k.flavour).map(toFlavour).sort(byFlavourName),
    };
  });
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .eq("is_active", true)
    .order("sort_order");
  if (error) fail("categories", error.message);
  return data;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) fail("category", error.message);
  return data;
}

/** Products in a category: those whose main category it is, plus those the admin also put in it. */
export async function getProductsByCategory(categoryId: string): Promise<ProductWithSizes[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data: links, error: linkError } = await db
    .from("product_categories")
    .select("product_id")
    .eq("category_id", categoryId)
    .limit(1000);
  // Until the extra-categories migration is run, carry on with each product's main category only.
  if (linkError) console.warn("Extra product categories not loaded:", linkError.message);
  const extraIds = (links ?? []).map((l) => l.product_id).filter((id) => UUID.test(id));
  const inCategory = extraIds.length
    ? `category_id.eq.${categoryId},id.in.(${extraIds.join(",")})`
    : `category_id.eq.${categoryId}`;
  const { data, error } = await db
    .from("products")
    .select(PRODUCT_COLUMNS)
    .or(inCategory)
    .eq("is_active", true)
    .is("variant_of", null)
    .order("sort_order")
    .order("name");
  if (error) fail("products", error.message);
  return withSizes(data);
}

export async function getFeaturedProducts(): Promise<ProductWithSizes[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("is_active", true)
    .eq("is_featured", true)
    .is("variant_of", null)
    .order("sort_order")
    .limit(12);
  if (error) fail("popular products", error.message);
  return withSizes(data);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) fail("product", error.message);
  return data;
}

/**
 * Every size a customer can pick on a product page: the main product plus its active sizes,
 * cheapest first. Works from either the main product or any of its sizes. Empty or one entry
 * means the product has a single size, so no size picker is shown.
 */
export async function getSizeGroup(product: { id: string; variant_of: string | null }): Promise<Size[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const mainId = product.variant_of ?? product.id;
  const { data, error } = await createPublicClient()
    .from("products")
    .select(SIZE_COLUMNS)
    .or(`id.eq.${mainId},variant_of.eq.${mainId}`)
    .is("flavour", null)
    .eq("is_active", true);
  if (error) fail("product sizes", error.message);
  return data.map(toSize).sort(bySizeOrder);
}

/**
 * The flavours a customer can pick on a product page (works from the main product or any flavour),
 * sorted by name. Empty when the product has no flavours.
 */
export async function getFlavourGroup(product: { id: string; variant_of: string | null }): Promise<Flavour[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const mainId = product.variant_of ?? product.id;
  const { data, error } = await createPublicClient()
    .from("products")
    .select(SIZE_COLUMNS)
    .eq("variant_of", mainId)
    .not("flavour", "is", null)
    .eq("is_active", true);
  if (error) fail("product flavours", error.message);
  return data.map(toFlavour).sort(byFlavourName);
}

/** Slugs for prerendering product pages at build time. */
export async function getAllProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("products")
    .select("slug")
    .eq("is_active", true);
  if (error) fail("product list", error.message);
  return data.map((p) => p.slug);
}

/**
 * Turn free text into safe search words. Only letters (any script, so Urdu
 * works), digits and spaces survive; this prevents breaking out of the
 * PostgREST filter syntax (commas, parentheses, dots, wildcards).
 */
export function toSearchWords(query: string): string[] {
  return query
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 0)
    .slice(0, 5)
    .map((w) => w.slice(0, 30));
}

export async function searchProducts(query: string): Promise<ProductWithSizes[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const words = toSearchWords(query);
  if (words.length === 0) return [];

  let request = createPublicClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("is_active", true)
    .or(LISTED);
  // Every word must match the English or Urdu name (AND across words).
  for (const w of words) {
    request = request.or(`name.ilike.%${w}%,name_urdu.ilike.%${w}%`);
  }
  const { data, error } = await request.order("name").limit(50);
  if (error) fail("search results", error.message);
  return withSizes(data);
}

/**
 * Every main product (sizes attached), grouped by category order then name.
 * Used by the "All products" list.
 */
export async function getAllProducts(): Promise<ProductWithSizes[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const [categories, { data, error }] = await Promise.all([
    getCategories(),
    createPublicClient()
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("is_active", true)
      .is("variant_of", null)
      .order("sort_order")
      .order("name")
      .limit(1000),
  ]);
  if (error) fail("all products", error.message);
  const order = new Map(categories.map((c, i) => [c.slug, i]));
  const sortOf = (p: Product) => (p.category ? (order.get(p.category.slug) ?? 999) : 999);
  // Array.prototype.sort is stable, so the product order inside each category is kept.
  return withSizes([...data].sort((a, b) => sortOf(a) - sortOf(b)));
}

/** One row of the search suggestions shown while typing. Public columns only. */
export type SearchSuggestion = {
  slug: string;
  name: string;
  name_urdu: string | null;
  unit_label: string;
  selling_price: number;
  image_url: string | null;
  in_stock: boolean;
};

/**
 * Small list of every main product for instant suggestions while typing.
 * The browser downloads it once and filters it locally, so suggestions appear without waiting.
 */
export async function getSearchIndex(): Promise<SearchSuggestion[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("products")
    .select("slug, name, name_urdu, unit_label, selling_price, image_url, in_stock")
    .eq("is_active", true)
    .or(LISTED)
    .order("name")
    .limit(2000);
  if (error) fail("search list", error.message);
  return data;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Current public details for the products in a cart (max 100 ids). */
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const clean = [...new Set(ids)].filter((id) => UUID.test(id)).slice(0, 100);
  if (clean.length === 0) return [];
  const { data, error } = await createPublicClient()
    .from("products")
    .select(PRODUCT_COLUMNS)
    .in("id", clean)
    .eq("is_active", true);
  if (error) fail("cart products", error.message);
  return data;
}

export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("store_settings")
    .select(
      "store_name, delivery_fee, min_order_amount, support_phone, support_whatsapp, delivery_areas, delivery_hours",
    )
    .single();
  if (error) fail("store settings", error.message);
  // The old default names are never shown: the shop is Online Karyana.
  const name = data.store_name?.trim();
  return { ...data, store_name: !name || /^grocery/i.test(name) ? "Online Karyana" : name };
}

export type PaymentDetails = {
  jazzcash_number: string | null;
  jazzcash_account_name: string | null;
  bank_name: string | null;
  bank_account_title: string | null;
  bank_account_number: string | null;
  bank_iban: string | null;
  easypaisa_number: string | null;
  easypaisa_account_name: string | null;
  jazzcash_qr_url: string | null;
  easypaisa_qr_url: string | null;
  bank_qr_url: string | null;
};

/** The shop's own JazzCash / Easypaisa / bank details (and QR codes) that customers send money TO. */
export async function getPaymentDetails(): Promise<PaymentDetails> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { data, error } = await createPublicClient()
    .from("store_settings")
    .select(
      "jazzcash_number, jazzcash_account_name, bank_name, bank_account_title, bank_account_number, bank_iban, easypaisa_number, easypaisa_account_name, jazzcash_qr_url, easypaisa_qr_url, bank_qr_url",
    )
    .single();
  if (error) fail("payment details", error.message);
  return data;
}

type Method = "cod" | "jazzcash" | "easypaisa" | "bank_transfer";

/** COD always; online methods only once the shop has entered its account details (place_order checks this too). */
export function availablePaymentMethods(pay: PaymentDetails): Method[] {
  const methods: Method[] = ["cod"];
  if (pay.jazzcash_number) methods.push("jazzcash");
  if (pay.easypaisa_number) methods.push("easypaisa");
  if (pay.bank_account_number || pay.bank_iban) methods.push("bank_transfer");
  return methods;
}
