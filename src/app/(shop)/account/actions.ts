"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, safeNextPath } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizePkMobile } from "@/lib/phone";

export type FormState = { error?: string; ok?: string } | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().replace(/\s+/g, " ").slice(0, max + 1);
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/profile");

  const fullName = text(formData, "fullName", 80);
  if (fullName.length < 2 || fullName.length > 80) return { error: "Please enter your name." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id);
  if (error) return { error: "Could not save. Please try again." };
  return { ok: "Saved." };
}

/** The optional map pin from the address form: null when not given, "bad" when it does not make sense. */
function readLocation(fd: FormData): { lat: number; lng: number; acc: number | null } | null | "bad" {
  const raw = (k: string) => String(fd.get(k) ?? "").trim();
  if (!raw("latitude") && !raw("longitude")) return null;
  const lat = Number(raw("latitude"));
  const lng = Number(raw("longitude"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return "bad";
  const acc = raw("location_accuracy_m") ? Number(raw("location_accuracy_m")) : NaN;
  return {
    lat: Math.round(lat * 1e6) / 1e6,
    lng: Math.round(lng * 1e6) / 1e6,
    acc: Number.isFinite(acc) && acc >= 0 ? Math.min(Math.round(acc), 100000) : null,
  };
}

type AddressValues = {
  label: string;
  recipient_name: string;
  phone: string;
  area: string;
  address_line: string;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy_m: number | null;
};

/** Reads and checks the address fields (the address page and the checkout both use this). */
function readAddress(
  formData: FormData,
  self: { name: string; phone: string | null },
): { error: string } | { values: AddressValues } {
  const label = text(formData, "label", 30) || "Home";
  // The receiver is not asked any more: it is the customer, with their own name and number.
  let recipient = text(formData, "recipient_name", 80) || self.name.trim().slice(0, 80);
  if (recipient.length < 2) recipient = "Customer";
  const phone = normalizePkMobile(String(formData.get("phone") ?? "") || (self.phone ?? ""));
  const landmark = text(formData, "landmark", 150);
  let line = text(formData, "address_line", 300);
  const location = readLocation(formData);
  if (location === "bad") return { error: "The map location looks wrong. Tap “Remove” under the map and try again." };
  // A customer who shared the map location is not asked for a village.
  let area = text(formData, "area", 80);
  if (!area && location) area = "Shared location";
  // With a shared map location the rider can find the door, so typing the address is optional.
  if (!line && location) line = "Shared map location";

  if (label.length > 30) return { error: "Label is too long." };
  if (!phone) return { error: "Your mobile number is missing. Please sign out and sign in again." };
  if (area.length < 2 || area.length > 80) return { error: "Please enter your area or village, or share your location on the map." };
  if (line.length < 5 || line.length > 300) return { error: "Please enter your full address (house, street, block), or share your location on the map." };
  if (landmark.length > 150) return { error: "Landmark is too long." };

  return {
    values: {
      label,
      recipient_name: recipient,
      phone,
      area,
      address_line: line,
      landmark: landmark || null,
      latitude: location?.lat ?? null,
      longitude: location?.lng ?? null,
      location_accuracy_m: location?.acc ?? null,
    },
  };
}

export async function saveAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/addresses");

  const id = String(formData.get("id") ?? "");
  const next = safeNextPath(formData.get("next"), "/account/addresses");
  const makeDefault = formData.get("is_default") === "on";
  const parsed = readAddress(formData, { name: user.fullName ?? "", phone: user.phone });
  if ("error" in parsed) return { error: parsed.error };
  const values = parsed.values;

  const supabase = await createClient();
  let addressId = id;
  if (id) {
    if (!UUID.test(id)) return { error: "Address not found." };
    const { data, error } = await supabase
      .from("addresses")
      .update(values)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: "Could not save the address. Please try again." };
  } else {
    const created = await insertAddress(supabase, user.id, values);
    if ("error" in created) return { error: created.error };
    addressId = created.id;
  }

  if (makeDefault) await supabase.rpc("set_default_address", { p_address_id: addressId });

  redirect(next.includes("?") ? `${next}&address=${addressId}` : `${next}?address=${addressId}`);
}

async function insertAddress(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  values: AddressValues,
): Promise<{ id: string } | { error: string }> {
  const { count } = await supabase.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", userId);
  if ((count ?? 0) >= 10) return { error: "You can save up to 10 addresses. Please delete one first." };
  const { data, error } = await supabase
    .from("addresses")
    .insert({ ...values, user_id: userId, is_default: false })
    .select("id")
    .single();
  if (error || !data) return { error: "Could not save the address. Please try again." };
  // The first address is always the default.
  if (count === 0) await supabase.rpc("set_default_address", { p_address_id: data.id });
  return { id: data.id };
}

/** Checkout: a customer who types a new delivery address right there. Saved to their addresses too. */
export async function addAddressAtCheckout(formData: FormData): Promise<{ id: string } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again to place your order." };
  const parsed = readAddress(formData, { name: user.fullName ?? "", phone: user.phone });
  if ("error" in parsed) return parsed;
  const supabase = await createClient();
  return insertAddress(supabase, user.id, parsed.values);
}

export async function deleteAddress(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/addresses");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/account/addresses");

  const supabase = await createClient();
  const { data: removed } = await supabase
    .from("addresses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("is_default")
    .maybeSingle();

  // Keep one default address if any remain. (Past orders keep their own copy of the address.)
  if (removed?.is_default) {
    const { data: newest } = await supabase
      .from("addresses")
      .select("id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (newest) await supabase.rpc("set_default_address", { p_address_id: newest.id });
  }
  redirect("/account/addresses");
}

export async function makeDefaultAddress(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/addresses");
  const id = String(formData.get("id") ?? "");
  if (UUID.test(id)) {
    const supabase = await createClient();
    await supabase.rpc("set_default_address", { p_address_id: id });
  }
  redirect("/account/addresses");
}
