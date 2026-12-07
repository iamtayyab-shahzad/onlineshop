import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/lib/orders";

/** Small building blocks shared by the admin pages (desktop + phone friendly). */

/** Shared look for every admin button and button-like link. */
export type BtnVariant = "primary" | "outline" | "danger" | "success" | "warn" | "whatsapp";
const BTN_TONE: Record<BtnVariant, string> = {
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
  outline: "border-2 border-border bg-background text-foreground hover:border-primary/60 hover:bg-secondary",
  danger: "border-2 border-destructive/60 bg-background text-destructive hover:bg-destructive/10",
  success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700",
  warn: "border-2 border-amber-500 bg-amber-50 text-amber-900 hover:bg-amber-100",
  whatsapp: "bg-[#25D366] text-white shadow-sm hover:bg-[#1ebe5a]",
};
export function btnCls(variant: BtnVariant = "primary", className?: string) {
  return cn(
    "inline-flex h-11 w-fit items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-[colors,transform] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
    BTN_TONE[variant],
    className,
  );
}

/** Round "Back" pill, the same style as the shop's back button. */
export function BackButton({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="mb-2 inline-flex h-10 w-fit items-center gap-2 rounded-full border bg-card py-1 pr-4 pl-1 text-sm font-semibold shadow-sm transition-colors hover:border-primary/50 active:scale-[0.98] active:bg-secondary"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <ChevronLeft className="size-5" aria-hidden />
      </span>
      {label}
    </Link>
  );
}

export function AdminTitle({
  title,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  backHref?: string;
  backLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col">
        {backHref && <BackButton href={backHref} label={backLabel} />}
        <h1 className="text-2xl font-bold">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, className, children }: { title?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border bg-card p-4", className)}>
      {title && <h2 className="mb-3 text-lg font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  href,
  tone,
  sub,
}: {
  label: string;
  value: string | number;
  href?: string;
  tone?: "warn";
  sub?: string;
}) {
  const body = (
    <>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn("text-2xl font-bold tabular-nums", tone === "warn" && "text-amber-700")}>{value}</span>
      {sub && <span className="text-sm font-medium text-muted-foreground tabular-nums">{sub}</span>}
    </>
  );
  const cls = "flex flex-col gap-1 rounded-xl border bg-card p-4";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-primary")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function LinkButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: BtnVariant;
}) {
  return (
    <Link href={href} className={btnCls(variant)}>
      {children}
    </Link>
  );
}

// Only three stages are used now. The older in-between values (kept in the database enum) show as "New".
const NEW_TONE = "bg-amber-100 text-amber-900";
const STATUS_TONE: Record<OrderStatus, string> = {
  placed: NEW_TONE,
  confirmed: NEW_TONE,
  sent_to_shop: NEW_TONE,
  packed: NEW_TONE,
  out_for_delivery: NEW_TONE,
  delivered: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-red-100 text-red-900",
};

export const ADMIN_STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "New",
  confirmed: "New",
  sent_to_shop: "New",
  packed: "New",
  out_for_delivery: "New",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_TONE[status])}>
      {ADMIN_STATUS_LABEL[status]}
    </span>
  );
}

const PAY_TONE: Record<PaymentStatus, string> = {
  unpaid: "bg-muted text-muted-foreground",
  pending_verification: "bg-amber-100 text-amber-900",
  paid: "bg-emerald-100 text-emerald-900",
  refunded: "bg-red-100 text-red-900",
};

const PAY_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  pending_verification: "Check payment",
  paid: "Paid",
  refunded: "Refunded",
};

export function PayBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", PAY_TONE[status])}>
      {PAY_LABEL[status]}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-muted p-6 text-center text-muted-foreground">{children}</p>;
}

/** Table that scrolls sideways on phones instead of breaking the layout. */
export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground uppercase">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
    </div>
  );
}

export const inputCls =
  "h-10 w-full rounded-lg border-2 border-input bg-background px-3 text-base outline-none focus-visible:border-primary";

export function Input({
  label,
  hint,
  className,
  ...props
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("flex flex-col gap-1 text-sm font-semibold", className)}>
      {label}
      <input className={inputCls} {...props} />
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Select({
  label,
  options,
  className,
  ...props
}: {
  label: string;
  options: { value: string; label: string }[];
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={cn("flex flex-col gap-1 text-sm font-semibold", className)}>
      {label}
      <select className={inputCls} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Check({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex h-10 items-center gap-2 text-sm font-semibold">
      <input type="checkbox" className="size-5 accent-primary" {...props} />
      {label}
    </label>
  );
}

/** Today's date in Pakistan as YYYY-MM-DD. */
export function pkDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(d);
}
