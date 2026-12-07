import type { Metadata } from "next";
import Link from "next/link";
import { adminDb } from "@/lib/auth";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Card, Empty, LinkButton, StatusBadge } from "@/components/admin/admin-ui";
import { setPaymentStatus } from "@/app/admin/_actions/orders";
import { PAYMENT_LABEL, formatDate, isOpenStatus } from "@/lib/orders";
import { ProofReview } from "./proof-review";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Payments" };

const COLS =
  "id, method, amount, transaction_ref, screenshot_path, status, admin_note, created_at, orders(id, order_number, total, delivery_name)";

export default async function PaymentsPage() {
  const { supabase } = await adminDb();
  const [{ data: proofs }, { data: recent }, { data: unpaid }] = await Promise.all([
    supabase.from("payment_proofs").select(COLS).eq("status", "submitted").order("created_at"),
    supabase
      .from("payment_proofs")
      .select(COLS)
      .neq("status", "submitted")
      .order("created_at", { ascending: false })
      .limit(20),
    // Orders nobody has paid for yet (cancelled ones do not count). Oldest first: they have waited longest.
    supabase
      .from("orders")
      .select("id, order_number, created_at, status, total, payment_method, delivery_name, delivery_phone, delivery_area")
      .eq("payment_status", "unpaid")
      .neq("status", "cancelled")
      .order("created_at")
      .limit(300),
  ]);
  const owed = (unpaid ?? []).filter((o) => o.status === "delivered");
  const notDelivered = (unpaid ?? []).filter((o) => isOpenStatus(o.status));
  const sum = (list: typeof owed) => list.reduce((s, o) => s + Number(o.total), 0);
  const unpaidList = (list: typeof owed) => (
    <div className="grid gap-3 md:grid-cols-2">
      {list.map((o) => (
        <Card key={o.id}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <Link href={`/admin/orders/${o.id}?from=payments`} className="text-lg font-bold text-primary">
                #{o.order_number}
              </Link>
              <p className="font-medium">{o.delivery_name}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(o.created_at)} · {o.delivery_area} · {PAYMENT_LABEL[o.payment_method]}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-lg font-bold tabular-nums">{formatPrice(o.total)}</span>
              <StatusBadge status={o.status} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
            <ActionForm action={setPaymentStatus} submit="Mark paid ✓" variant="success" inline>
              <input type="hidden" name="order_id" value={o.id} />
              <input type="hidden" name="payment_status" value="paid" />
            </ActionForm>
            <a href={`tel:${o.delivery_phone}`} className="text-sm font-semibold text-primary">
              Call {o.delivery_phone}
            </a>
          </div>
        </Card>
      ))}
    </div>
  );
  const block = (list: typeof proofs) =>
    list?.map((p) => (
      <Card key={p.id}>
        {p.orders && (
          <p className="mb-2 text-sm">
            <Link href={`/admin/orders/${p.orders.id}?from=payments`} className="font-semibold text-primary">
              Order #{p.orders.order_number}
            </Link>
            {` · ${p.orders.delivery_name} · order total ${formatPrice(p.orders.total)}`}
          </p>
        )}
        <ProofReview proof={p} />
      </Card>
    ));
  return (
    <div className="flex flex-col gap-4">
      <AdminTitle title="Payments">
        <LinkButton href="/admin/settings#payments" variant="outline">
          Payment accounts &amp; QR codes
        </LinkButton>
      </AdminTitle>
      <section className="flex flex-col gap-3">
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">Delivered but not paid yet</p>
          <p className="text-2xl font-bold text-amber-950 tabular-nums">{formatPrice(sum(owed))}</p>
          <p className="text-xs text-amber-900">
            {owed.length} {owed.length === 1 ? "customer has" : "customers have"} to pay you. Tap “Mark paid” when the money comes.
          </p>
        </div>
        {owed.length ? unpaidList(owed) : <Empty>Everyone who got their order has paid.</Empty>}
      </section>

      <h2 className="mt-4 text-lg font-bold">Payment screenshots to check</h2>
      <p className="text-sm text-muted-foreground">
        Open your JazzCash / Easypaisa / bank app and find the transaction ID and amount before marking an order paid.
      </p>
      {proofs?.length ? block(proofs) : <Empty>No payments waiting.</Empty>}
      {!!recent?.length && (
        <>
          <h2 className="mt-4 text-lg font-bold">Recently checked</h2>
          {block(recent)}
        </>
      )}

      {notDelivered.length > 0 && (
        <details className="mt-4 rounded-xl border bg-card p-4">
          <summary className="cursor-pointer text-lg font-bold">
            Not delivered yet, not paid ({notDelivered.length} · {formatPrice(sum(notDelivered))})
          </summary>
          <p className="my-2 text-sm text-muted-foreground">
            Open orders (mostly cash on delivery). Use “Complete (paid)” on In progress when you deliver them.
          </p>
          {unpaidList(notDelivered)}
        </details>
      )}
    </div>
  );
}
