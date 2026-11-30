"use server";

import { refresh } from "next/cache";
import { adminDb } from "@/lib/auth";
import { isUuid, type ActionState } from "@/lib/admin-types";

const NOT_READY = "Run the phone-check database update first (see README).";

function isMissingFunction(code: string) {
  return code === "PGRST202" || code === "42883";
}

/** The admin confirmed the number (for example: the customer phoned from it). */
export async function markPhoneVerified(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await adminDb();
  const id = fd.get("user_id");
  if (!isUuid(id)) return { error: "Invalid request." };
  const { error } = await supabase.rpc("admin_mark_phone_verified", { p_user: id });
  if (error) return { error: isMissingFunction(error.code) ? NOT_READY : "Could not save. Please try again." };
  refresh();
  return { ok: "Number marked as checked." };
}

/**
 * Temporary password for a customer who phoned the shop. The customer is signed out on every phone
 * and signs in with this password. They can change it later with "Forgot password?".
 */
export async function setCustomerPassword(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { supabase } = await adminDb();
  const id = fd.get("user_id");
  const password = String(fd.get("password") ?? "");
  if (!isUuid(id)) return { error: "Invalid request." };
  if (password.length < 6 || password.length > 72) return { error: "Password must be 6 to 72 letters or numbers." };
  const { error } = await supabase.rpc("admin_set_password", { p_user: id, p_password: password });
  if (error) {
    if (isMissingFunction(error.code)) return { error: NOT_READY };
    if (error.message.includes("not_for_admins")) return { error: "Admin passwords cannot be changed here." };
    return { error: "Could not change the password. Please try again." };
  }
  return { ok: "Password changed. Tell the customer the new password on the phone." };
}
