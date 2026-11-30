import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  fullName: string;
  phone: string | null;
  isAdmin: boolean;
  /** The customer proved the number is theirs (WhatsApp code). Admins always count as checked. */
  phoneVerified: boolean;
};

/**
 * The signed-in customer, or null. Reads the session cookie, so call it only
 * inside a <Suspense> boundary or a server action. Deduplicated per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  // "*" so this keeps working before the phone-check migration has been run (no such column yet).
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();

  return {
    id: userId,
    fullName: profile?.full_name ?? "",
    phone: profile?.phone ?? null,
    isAdmin: profile?.role === "admin",
    phoneVerified: isPhoneVerified(profile),
  };
});

/**
 * True when the profile's number was checked. Before the migration that adds the column has run,
 * everyone counts as checked, so the shop keeps working exactly as before.
 */
export function isPhoneVerified(profile: { role?: string | null; phone_verified_at?: string | null } | null): boolean {
  if (!profile) return false;
  if (profile.role === "admin") return true;
  if (!("phone_verified_at" in profile)) return true;
  return !!profile.phone_verified_at;
}

/** Where a customer whose number is not checked yet goes before anything else. */
export function verifyPhonePath(next: string, sent = false): string {
  return `/verify-phone?next=${encodeURIComponent(next)}${sent ? "&sent=1" : ""}`;
}

/**
 * Like getCurrentUser, but sends signed-out visitors to the sign-in page and back afterwards,
 * and customers whose number is not checked yet to the WhatsApp-code page first.
 */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  if (!user.phoneVerified) redirect(verifyPhonePath(returnTo));
  return user;
}

/**
 * Customers sign in with phone + password. Supabase's password sign-in needs an
 * email-style id, so each phone maps to an internal one ("923001234567@…").
 * Customers never see it, and no email is ever sent to it.
 */
export function loginIdForPhone(phone03: string): string {
  // Supabase rejects reserved domains (.local, .test). The default is this project's own
  // Supabase host: it resolves in DNS and receives no mail. Set AUTH_PHONE_EMAIL_DOMAIN
  // before launch if you prefer your own domain. Never change it once customers exist,
  // or their existing logins stop matching.
  const domain =
    process.env.AUTH_PHONE_EMAIL_DOMAIN || new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname;
  return `92${phone03.slice(1)}@${domain}`;
}

/** Only allow returning to a page on this site (prevents redirects to other websites). */
export function safeNextPath(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.length > 200) return fallback;
  return value;
}

/**
 * Guard for every admin page and admin server action. The role is read from
 * the database on each request (never from the browser), and Row Level
 * Security checks it again inside Postgres.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  // The WhatsApp-code check runs next to the profile read, so it adds no waiting time.
  const [user, gate] = await Promise.all([getCurrentUser(), adminGate()]);
  if (!user) redirect("/admin/login");
  if (!user.isAdmin) redirect("/admin/login?denied=1");
  if (gate?.required && !gate.verified) redirect("/admin/login");
  return user;
}

export type AdminGate = { admin: boolean; required: boolean; verified: boolean };

/**
 * Whether the WhatsApp login code is switched on and this session has entered it. Deduplicated per request.
 * The database enforces it too (private.is_admin() is false for an unverified session), so if this call
 * ever fails the admin screens simply find no data; it never opens anything up.
 */
export const adminGate = cache(async (): Promise<AdminGate | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_gate_status");
  if (error || !data || typeof data !== "object" || Array.isArray(data)) return null;
  const g = data as Record<string, unknown>;
  return { admin: g.admin === true, required: g.required === true, verified: g.verified === true };
});

/** Supabase client for admin pages and actions: checks the admin role first, every time. */
export async function adminDb() {
  const user = await requireAdmin();
  const supabase = await createClient();
  return { user, supabase };
}
