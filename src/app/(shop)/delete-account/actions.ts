"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type DeleteAccountState = { error?: string } | null;

/** Removes every file the customer uploaded (voice notes, order photos, payment screenshots). */
async function removeUploads(userId: string): Promise<boolean> {
  const supabase = await createClient();
  let ok = true;
  for (const bucket of ["voice-orders", "payment-proofs"] as const) {
    const storage = supabase.storage.from(bucket);
    // Files sit directly in the customer's own folder; remove in rounds of up to 1000.
    for (let round = 0; round < 20; round++) {
      const { data, error } = await storage.list(userId, { limit: 1000 });
      if (error) {
        ok = false;
        break;
      }
      const names = (data ?? []).filter((f) => f.id).map((f) => `${userId}/${f.name}`);
      if (names.length === 0) break;
      const { error: delErr } = await storage.remove(names);
      if (delErr) {
        ok = false;
        break;
      }
    }
  }
  return ok;
}

export async function deleteMyAccount(_prev: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/delete-account");
  if (user.isAdmin) return { error: "Shop admin accounts cannot be deleted here." };
  if (formData.get("confirm") !== "yes") return { error: "Please tick the box to confirm." };

  const supabase = await createClient();

  // Check first that no order is still on its way, so we never delete files and then fail.
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .not("status", "in", "(delivered,cancelled)");
  if (count) {
    return {
      error: "You still have an order in progress. Please wait until it is delivered, or call us to cancel it.",
    };
  }

  if (!(await removeUploads(user.id))) {
    return { error: "Could not remove your photos and voice notes. Please try again." };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[delete-account] failed", error.code, error.message);
    return {
      error: error.code === "P0001" ? error.message : "Could not delete your account. Please try again, or call us.",
    };
  }

  await supabase.auth.signOut();
  redirect("/");
}
