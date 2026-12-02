"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { MapPinPlus } from "lucide-react";
import { addAddressAtCheckout } from "@/app/(shop)/account/actions";
import { Field, FormError } from "@/components/form";
import { LocationPicker, type Loc } from "@/components/location-picker";
import type { Address } from "@/lib/account";
import { cart, lineTotal, useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { PAYMENT_LABEL, type PaymentMethod } from "@/lib/orders";
import { placeOrder } from "./actions";

const noop = () => () => {};

const PAYMENT_HINT: Record<PaymentMethod, string> = {
  cod: "Pay in cash when your order arrives.",
  jazzcash: "We will show you our JazzCash number and QR code after you order. We confirm payment before delivery.",
  easypaisa: "We will show you our Easypaisa number and QR code after you order. We confirm payment before delivery.",
  bank_transfer: "We will show you our bank details after you order. We confirm payment before delivery.",
};

export function CheckoutForm({
  addresses,
  selectedAddressId,
  deliveryFee,
  minOrder,
  paymentMethods,
  defaults,
}: {
  addresses: Address[];
  selectedAddressId: string | null;
  deliveryFee: number;
  minOrder: number;
  /** Only the methods the shop has set up (COD is always there). */
  paymentMethods: PaymentMethod[];
  /** Name and number to pre-fill when the customer types a new address. */
  defaults: { name: string; phone: string };
}) {
  const router = useRouter();
  const lines = useCart();
  const ready = useSyncExternalStore(noop, () => true, () => false);
  // "new" = the customer is typing another address right here.
  const [addressId, setAddressId] = useState<string>(selectedAddressId ?? "new");
  const [nName, setNName] = useState(defaults.name);
  const [nPhone, setNPhone] = useState(defaults.phone);
  const [nArea, setNArea] = useState("");
  const [nLine, setNLine] = useState("");
  const [nLandmark, setNLandmark] = useState("");
  const [nLoc, setNLoc] = useState<Loc | null>(null);
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>();
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  // One id per checkout attempt: pressing the button twice never makes two orders.
  const requestId = useRef<string | null>(null);
  // An address typed here is saved once; pressing Place order again reuses it.
  const created = useRef<{ key: string; id: string } | null>(null);

  if (!ready) return <div className="h-60 animate-pulse rounded-2xl bg-muted" aria-busy="true" />;
  if (done) return <p className="rounded-2xl bg-secondary p-6 text-center text-lg font-semibold">Order placed! Opening it…</p>;

  if (lines.length === 0) {
    return (
      <div className="rounded-2xl bg-muted p-8 text-center">
        <p className="text-lg font-semibold">Your cart is empty</p>
        <Link
          href="/"
          className="mt-4 inline-flex h-14 items-center justify-center gap-2 rounded-full bg-primary px-7 text-lg font-bold text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
        >
          Start shopping
        </Link>
      </div>
    );
  }

  const subtotal = lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const itemCount = lines.length;
  const belowMin = subtotal < minOrder;

  function submit() {
    setError(null);
    setErrorCode(undefined);
    requestId.current ??= crypto.randomUUID();
    startTransition(async () => {
      try {
        let useAddress = addressId;
        if (addressId === "new") {
          const key = JSON.stringify([nName, nPhone, nArea, nLine, nLandmark, nLoc]);
          if (created.current?.key === key) {
            useAddress = created.current.id;
          } else {
            const fd = new FormData();
            fd.set("label", "Other");
            fd.set("recipient_name", nName);
            fd.set("phone", nPhone);
            fd.set("area", nArea);
            fd.set("address_line", nLine);
            fd.set("landmark", nLandmark);
            if (nLoc) {
              fd.set("latitude", String(nLoc.lat));
              fd.set("longitude", String(nLoc.lng));
              fd.set("location_accuracy_m", nLoc.acc == null ? "" : String(nLoc.acc));
            }
            const added = await addAddressAtCheckout(fd);
            if ("error" in added) {
              setError(added.error);
              return;
            }
            created.current = { key, id: added.id };
            useAddress = added.id;
          }
        }
        const res = await placeOrder({
          items: lines.map((l) => (l.amount ? { id: l.id, amount: l.amount } : { id: l.id, qty: l.qty })),
          addressId: useAddress,
          paymentMethod: payment,
          note,
          requestId: requestId.current,
        });
        if (res.ok) {
          setDone(true);
          cart.clear();
          router.replace(`/checkout/success/${res.id}`);
        } else {
          setError(res.error);
          setErrorCode(res.code);
          // The cart changed on the server's side: next attempt is a new order request.
          if (res.code && res.code !== "not_signed_in") requestId.current = null;
        }
      } catch {
        setError(
          navigator.onLine
            ? "Something went wrong. Please press Place order again. If it keeps happening, call us."
            : "No internet connection. Please check it and press Place order again.",
        );
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="h-address" className="flex flex-col gap-3">
        <h2 id="h-address" className="text-xl font-bold">
          1. Where should we deliver?
        </h2>
        {addresses.map((a) => (
          <label
            key={a.id}
            className="flex items-start gap-3 rounded-2xl border-2 bg-card p-4 text-base has-checked:border-primary has-checked:bg-secondary"
          >
            <input
              type="radio"
              name="address"
              checked={addressId === a.id}
              onChange={() => setAddressId(a.id)}
              className="mt-1 size-5 accent-primary"
            />
            <span>
              <span className="block font-semibold">
                {a.label} · {a.recipient_name}
              </span>
              <span className="block">
                {a.address_line}, {a.area}
              </span>
              {a.landmark && <span className="block text-muted-foreground">Near: {a.landmark}</span>}
              {a.latitude != null && <span className="block text-sm font-medium text-primary">📍 Map location saved</span>}
            </span>
          </label>
        ))}

        {addresses.length > 0 && (
          <label className="flex items-center gap-3 rounded-2xl border-2 border-dashed bg-card p-4 text-base font-semibold has-checked:border-solid has-checked:border-primary has-checked:bg-secondary">
            <input
              type="radio"
              name="address"
              checked={addressId === "new"}
              onChange={() => setAddressId("new")}
              className="size-5 accent-primary"
            />
            <MapPinPlus className="size-5 text-primary" aria-hidden />
            Deliver to a different address
          </label>
        )}

        {addressId === "new" && (
          <div className="flex flex-col gap-4 rounded-2xl border-2 border-primary/40 bg-card p-4">
            <Field
              label="Area / village"
              name="n-area"
              required
              maxLength={80}
              autoComplete="off"
              placeholder="e.g. Musa Khel Bazar, or your wanda"
              value={nArea}
              onChange={(e) => setNArea(e.target.value)}
            />
            <Field
              label="House, street and full address"
              name="n-line"
              multiline
              rows={3}
              required
              maxLength={300}
              placeholder="e.g. House 12, near the main road"
              value={nLine}
              onChange={(e) => setNLine(e.target.value)}
            />
            <Field
              label="Nearby landmark (optional)"
              name="n-landmark"
              maxLength={150}
              placeholder="e.g. Near Al-Noor Mosque"
              value={nLandmark}
              onChange={(e) => setNLandmark(e.target.value)}
            />
            <LocationPicker initial={null} onChange={setNLoc} />
            <Field
              label="Receiver’s name"
              name="n-name"
              required
              maxLength={80}
              autoComplete="name"
              value={nName}
              onChange={(e) => setNName(e.target.value)}
            />
            <Field
              label="Receiver’s mobile number"
              name="n-phone"
              type="tel"
              inputMode="tel"
              required
              maxLength={20}
              autoComplete="tel"
              placeholder="0300 1234567"
              value={nPhone}
              onChange={(e) => setNPhone(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">This address is also saved in My addresses for next time.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="h-pay" className="flex flex-col gap-3">
        <h2 id="h-pay" className="text-xl font-bold">
          2. How will you pay?
        </h2>
        {paymentMethods.map((m) => (
          <label
            key={m}
            className="flex items-start gap-3 rounded-2xl border-2 bg-card p-4 has-checked:border-primary has-checked:bg-secondary"
          >
            <input
              type="radio"
              name="payment"
              checked={payment === m}
              onChange={() => setPayment(m)}
              className="mt-1 size-5 accent-primary"
            />
            <span>
              <span className="block text-lg font-semibold">{PAYMENT_LABEL[m]}</span>
              <span className="block text-sm text-muted-foreground">{PAYMENT_HINT[m]}</span>
            </span>
          </label>
        ))}
      </section>

      <section aria-labelledby="h-note" className="flex flex-col gap-2">
        <h2 id="h-note" className="text-xl font-bold">
          3. Note for us (optional)
        </h2>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="e.g. Please call when you arrive"
          className="rounded-xl border-2 bg-background p-3 text-lg"
        />
      </section>

      <section aria-label="Order summary" className="rounded-2xl border bg-card p-4 text-lg">
        <dl className="flex flex-col gap-2">
          <div className="flex justify-between">
            <dt>Items ({itemCount})</dt>
            <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd className="tabular-nums">{formatPrice(deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-xl font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(subtotal + deliveryFee)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-sm text-muted-foreground">Final prices are checked when you place the order.</p>
      </section>

      <FormError message={error ?? undefined} />
      {(errorCode === "item_unavailable" || errorCode === "below_minimum" || belowMin) && (
        <Link href="/cart" className="flex h-12 items-center justify-center rounded-xl border-2 text-base font-semibold">
          Go back to cart
        </Link>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={pending || belowMin}
        className="flex h-14 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-60"
      >
        {pending ? "Placing order…" : belowMin ? `Minimum order ${formatPrice(minOrder)}` : "Place order"}
      </button>
    </div>
  );
}
