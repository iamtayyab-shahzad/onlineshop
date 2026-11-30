import "server-only";
import { randomInt } from "node:crypto";
import { after } from "next/server";
import type { PostgrestError } from "@supabase/supabase-js";
import type { createClient } from "@/lib/supabase/server";
import { getStoreSettings } from "@/lib/catalog";
import { formatPkMobile } from "@/lib/phone";
import { normalizeWhatsapp, sendWhatsapp, wahaConfigured } from "@/lib/waha";

/**
 * 6-digit codes on WhatsApp: checking a customer's number, and "Forgot password".
 * The app makes the code, the database keeps only its hash and enforces every limit
 * (1 per minute and 5 per hour per number, 100 per hour for the whole shop, 5 wrong tries,
 * 10 minutes). Only the sending lives here, so it can later be swapped for SMS.
 */

type Db = Awaited<ReturnType<typeof createClient>>;
export type CodePurpose = "verify" | "reset";

export const NOT_READY =
  "Checking numbers by WhatsApp is not switched on yet. Please call us and we will help you.";

const DB_ERRORS: Record<string, string> = {
  too_many_codes: "Too many codes were sent to this number. Please wait an hour and try again, or call us.",
  wait_a_moment: "A code was just sent. Please wait 1 minute before asking for a new one.",
  busy: "Too many people are asking for codes right now. Please try again in a few minutes.",
  not_signed_in: "Please sign in again.",
  bad_password: "Password must be 6 to 72 letters or numbers.",
};

export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** The server can send codes: WhatsApp server and the shared secret are set. */
export function codesConfigured(): boolean {
  return !!process.env.NOTIFY_SECRET && wahaConfigured();
}

/** A friendly sentence for a database error from one of the code functions. */
export function codeDbError(error: PostgrestError, fallback: string): string {
  // The functions do not exist yet: the migration has not been run.
  if (error.code === "PGRST202" || error.code === "42883") return NOT_READY;
  const key = Object.keys(DB_ERRORS).find((k) => error.message.includes(k));
  if (!key) console.error("[phone code]", error.code, error.message);
  return key ? DB_ERRORS[key] : fallback;
}

/** Sends the code. The free WhatsApp server can be asleep for a moment, so it tries twice. */
export async function sendCodeMessage(toDigits: string, code: string, purpose: CodePurpose): Promise<boolean> {
  const to = normalizeWhatsapp(toDigits);
  if (!to) return false;
  const shop = await getStoreSettings().then((s) => s.store_name || "our shop", () => "our shop");
  const text =
    purpose === "verify"
      ? `Your code for ${shop} is ${code}. It works for 10 minutes. Do not share this code with anyone.`
      : `Your password reset code for ${shop} is ${code}. It works for 10 minutes. If you did not ask for it, ignore this message. Do not share this code with anyone.`;
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await sendWhatsapp(to, text);
      return true;
    } catch (e) {
      lastError = e instanceof Error ? e.message : "unknown error";
    }
  }
  console.error(`[phone code] ${purpose} code could not be sent:`, lastError);
  return false;
}

export type IssueResult = { ok: true; already?: boolean; to?: string } | { ok: false; error: string };

/**
 * Makes and sends a code that checks the signed-in customer's number.
 * background: send the WhatsApp message after the response (sign-in / sign-up stay fast even when
 * the WhatsApp server is slow to wake up); the customer can ask for a new code if it never comes.
 */
export async function issueVerifyCode(supabase: Db, opts: { background?: boolean } = {}): Promise<IssueResult> {
  if (!codesConfigured()) return { ok: false, error: NOT_READY };
  const code = newCode();
  const { data, error } = await supabase.rpc("phone_verify_send", {
    p_secret: process.env.NOTIFY_SECRET!,
    p_code: code,
  });
  if (error) return { ok: false, error: codeDbError(error, "We could not make a code. Please try again.") };
  const result = (data ?? {}) as { already?: boolean; to?: string };
  if (result.already) return { ok: true, already: true };
  if (opts.background && result.to) {
    const to = result.to;
    after(() => sendCodeMessage(to, code, "verify"));
    return { ok: true, to };
  }
  if (!result.to || !(await sendCodeMessage(result.to, code, "verify"))) {
    return { ok: false, error: "The WhatsApp message could not be sent. Wait 1 minute and press “Send code again”." };
  }
  return { ok: true, to: result.to };
}

/** "923001234567" → "0300 1234567" for messages on screen. */
export function showNumber(digits: string | null | undefined): string {
  if (!digits) return "";
  return formatPkMobile(digits.startsWith("92") ? `0${digits.slice(2)}` : digits);
}
