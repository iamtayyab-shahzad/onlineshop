export type ActionState = { ok?: string; error?: string } | null;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

/** Read a trimmed text field; empty → null. */
export function text(fd: FormData, name: string, max = 200): string | null {
  const v = String(fd.get(name) ?? "").trim();
  if (!v) return null;
  return v.slice(0, max);
}

/** Read a number field; empty → null; NaN → undefined (invalid). */
export function num(fd: FormData, name: string): number | null | undefined {
  const raw = String(fd.get(name) ?? "").trim().replace(/,/g, "");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export const bool = (fd: FormData, name: string) => fd.get(name) === "on" || fd.get(name) === "true";

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Where an order page was opened from, so its Back button returns there (`?from=deliveries`). */
const ORDER_BACK = {
  orders: { href: "/admin/orders", label: "Back to orders" },
  deliveries: { href: "/admin/deliveries", label: "Back to In progress" },
  payments: { href: "/admin/payments", label: "Back to payments" },
  voice: { href: "/admin/voice", label: "Back to voice & photo orders" },
  dashboard: { href: "/admin/dashboard", label: "Back to dashboard" },
} as const;
export type OrderFrom = keyof typeof ORDER_BACK;

export function orderFrom(v: unknown): OrderFrom {
  return typeof v === "string" && Object.hasOwn(ORDER_BACK, v) ? (v as OrderFrom) : "orders";
}

export function orderBack(from: OrderFrom) {
  return ORDER_BACK[from];
}

/** `?from=…` for links between the order pages (empty for the default, the orders list). */
export function fromQuery(from: OrderFrom): string {
  return from === "orders" ? "" : `?from=${from}`;
}
