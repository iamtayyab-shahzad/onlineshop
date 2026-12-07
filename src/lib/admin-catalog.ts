import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/** One product tile in the admin "add items" picker (selling price only, never supplier prices). */
export type PickerProduct = {
  id: string;
  name: string;
  name_urdu: string | null;
  unit_label: string;
  unit_name: string;
  image_url: string | null;
  price: number;
  /** Can be bought by rupee amount ("Rs 100 of potatoes"). */
  byAmount: boolean;
  step: number;
  in_stock: boolean;
  category: string;
  icon: string | null;
};

/** Every active product (sizes and flavours included), grouped by category, for the order editor. */
export async function loadPickerCatalog(supabase: SupabaseClient<Database>): Promise<PickerProduct[]> {
  const { data } = await supabase
    .from("products")
    .select(
      "id, name, name_urdu, unit_label, image_url, selling_price, purchase_method, qty_step, in_stock, category:categories!products_category_id_fkey(name, icon, sort_order), unit:units(name, allow_decimal)",
    )
    .eq("is_active", true)
    .order("name")
    .limit(2000);
  return (data ?? [])
    .map((p) => ({
      id: p.id,
      name: p.name,
      name_urdu: p.name_urdu,
      unit_label: p.unit_label,
      unit_name: p.unit?.name ?? "",
      image_url: p.image_url,
      price: Number(p.selling_price),
      byAmount: p.purchase_method !== "quantity",
      step: p.unit?.allow_decimal ? Number(p.qty_step) || 1 : Math.max(1, Math.round(Number(p.qty_step) || 1)),
      in_stock: p.in_stock,
      category: p.category?.name ?? "Other",
      icon: p.category?.icon ?? null,
      sort: p.category?.sort_order ?? 9999,
    }))
    .sort((a, b) => a.sort - b.sort || a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
    .map((p) => {
      const { sort, ...rest } = p;
      void sort;
      return rest;
    });
}
