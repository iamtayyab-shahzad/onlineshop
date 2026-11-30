"use server";

import { redirect } from "next/navigation";
import { getCurrentUser, safeNextPath, loginIdForPhone } from "@/lib/auth";
import { normalizePkMobile, formatPkMobile } from "@/lib/phone";
import { codeDbError, codesConfigured, issueVerifyCode, newCode, NOT_READY, sendCodeMessage } from "@/lib/phone-codes";
import { createClient } from "@/lib/supabase/server";

export type CodeFormState = {
  error?: string;
  ok?: string;
  /** Forgot password: which screen to show, and the number the code went to. */
  step?: "phone" | "code";
  phone?: string;
} | null;

const CODE_ERROR = "Enter the 6 numbers from the WhatsApp message.";

function checkWordMessage(word: unknown): string {
  switch (word) {
    case "wrong":
      return "That code is not right. Check the WhatsApp message and try again.";
    case "expired":
      return "This code has expired. Press “Send code again”.";
    case "locked":
      return "Too many wrong tries. Press “Send code again” for a new code.";
    default:
      return "Please press “Send code again” first.";
  }
}

/* ------------------------------------------------------------------ */
/* Checking the number of the signed-in customer                        */
/* ------------------------------------------------------------------ */

export async function sendVerifyCode(_prev: CodeFormState, formData: FormData): Promise<CodeFormState> {
  const next = safeNextPath(formData.get("next"));
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (user.phoneVerified) redirect(next);

  const supabase = await createClient();
  const result = await issueVerifyCode(supabase);
  if (!result.ok) return { error: result.error };
  if (result.already) redirect(next);
  return { ok: "New code sent. Check your WhatsApp." };
}

export async function checkVerifyCode(_prev: CodeFormState, formData: FormData): Promise<CodeFormState> {
  const next = safeNextPath(formData.get("next"));
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { error: CODE_ERROR };

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("phone_verify_check", { p_code: code });
  if (error) return { error: codeDbError(error, "We could not check the code. Please try again.") };
  if (data !== "ok") return { error: checkWordMessage(data) };
  redirect(next);
}

/* ------------------------------------------------------------------ */
/* Forgot password                                                      */
/* ------------------------------------------------------------------ */

export async function sendResetCode(_prev: CodeFormState, formData: FormData): Promise<CodeFormState> {
  const resend = formData.get("resend") === "1";
  const phone = normalizePkMobile(String(formData.get("phone") ?? "").slice(0, 30));
  const back = (error: string): CodeFormState =>
    resend && phone ? { step: "code", phone, error } : { step: "phone", phone: phone ?? undefined, error };

  if (!phone) return back("Please enter a valid mobile number, like 0300 1234567.");
  if (!codesConfigured()) return back(NOT_READY);

  const code = newCode();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("password_reset_send", {
    p_secret: process.env.NOTIFY_SECRET!,
    p_phone: phone,
    p_code: code,
  });
  if (error) return back(codeDbError(error, "We could not make a code. Please try again."));
  if (data === "no_account") {
    return back("There is no account with this number. Check the number, or create a new account.");
  }
  if (!(await sendCodeMessage(phone, code, "reset"))) {
    return back("The WhatsApp message could not be sent. Wait 1 minute and try again.");
  }
  return { step: "code", phone, ok: `We sent a 6-digit code to WhatsApp ${formatPkMobile(phone)}.` };
}

export async function finishReset(_prev: CodeFormState, formData: FormData): Promise<CodeFormState> {
  const next = safeNextPath(formData.get("next"));
  const phone = normalizePkMobile(String(formData.get("phone") ?? "").slice(0, 30));
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  const password = String(formData.get("password") ?? "");
  if (!phone) return { step: "phone", error: "Please enter your mobile number again." };
  const stay = (error: string): CodeFormState => ({ step: "code", phone, error });

  if (code.length !== 6) return stay(CODE_ERROR);
  if (password.length < 6) return stay("New password must be at least 6 letters or numbers.");
  if (password.length > 72) return stay("New password is too long (72 characters at most).");
  if (!process.env.NOTIFY_SECRET) return stay(NOT_READY);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("password_reset_finish", {
    p_secret: process.env.NOTIFY_SECRET,
    p_phone: phone,
    p_code: code,
    p_password: password,
  });
  if (error) return stay(codeDbError(error, "We could not change the password. Please try again."));
  if (data === "no_account") return { step: "phone", error: "There is no account with this number." };
  if (data !== "ok") return stay(checkWordMessage(data));

  // Password changed and every other sign-in was signed out. Sign this phone in with the new password.
  await supabase.auth.signOut({ scope: "local" });
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: loginIdForPhone(phone), password });
  if (signInError) redirect(`/login?next=${encodeURIComponent(next)}&reset=1`);
  redirect(next);
}

/** One entry point for both "Forgot password" screens, so the page always shows the latest answer. */
export async function forgotPassword(prev: CodeFormState, formData: FormData): Promise<CodeFormState> {
  return formData.get("intent") === "finish" ? finishReset(prev, formData) : sendResetCode(prev, formData);
}
