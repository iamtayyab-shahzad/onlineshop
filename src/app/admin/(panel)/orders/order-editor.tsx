"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, Search, Trash2, X } from "lucide-react";
import { ActionForm } from "@/components/admin/action-form";
import { btnCls, inputCls } from "@/components/admin/admin-ui";
import type { PickerProduct } from "@/lib/admin-catalog";
import { formatPrice } from "@/lib/format";
import { lineTotal, type EditorLine } from "@/lib/order-edit";
import { PAYMENT_LABEL, PAYMENT_METHODS } from "@/lib/orders";
import { amountToQty, formatQty } from "@/lib/quantity";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/lib/admin-types";

type Line = {
  key: string;
  id?: string;
  product_id?: string;
  name: string;
  unit_label: string;
  unit_name?: string;
  image?: string | null;
  price: string;
  qty: string;
  /** "Rs 150 worth": the quantity is worked out from the amount and the price. */
  amount?: string;
  custom?: boolean;
};

const num = (v: string) => {
  const n = Number(v.trim().replace(/,/g, ""));
  return v.trim() !== "" && Number.isFinite(n) ? n : NaN;
};

let counter = 0;
const nextKey = () => `l${++counter}`;

/** The quantity this line will be saved with. */
const qtyOf = (l: Line) => (l.amount !== undefined ? amountToQty(num(l.amount) || 0, num(l.price) || 0) : num(l.qty));
const roundQty = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Order lines editor, used both to edit an existing order and to create an order from a voice/photo message.
 * Products are picked from a shop-style grid (tap + to add, − / + to change, "Rs" to buy by amount).
 * Totals update as you type; nothing is saved until the button at the bottom is pressed.
 */
export function OrderEditor({
  action,
  hidden,
  submit,
  catalog,
  initialItems,
  initialDiscount,
  initialFee,
  initialNote,
  noteLabel = "Note on the order history (optional)",
  paymentChoice,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  hidden: Record<string, string>;
  submit: string;
  catalog: PickerProduct[];
  initialItems: EditorLine[];
  initialDiscount: number;
  initialFee: number;
  initialNote: string;
  noteLabel?: string;
  /** Show a "how will they pay" choice (used when creating an order). */
  paymentChoice?: boolean;
}) {
  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const [lines, setLines] = useState<Line[]>(() =>
    initialItems.map((l) => {
      const p = l.product_id ? byId.get(l.product_id) : undefined;
      return {
        key: nextKey(),
        id: l.id,
        product_id: l.product_id,
        name: l.name,
        unit_label: l.unit_label,
        unit_name: p?.unit_name,
        image: p?.image_url,
        price: String(l.unit_price),
        qty: String(l.quantity),
      };
    }),
  );
  const [discount, setDiscount] = useState(initialDiscount ? String(initialDiscount) : "");
  const [fee, setFee] = useState(String(initialFee));
  const [note, setNote] = useState(initialNote);

  const patch = (key: string, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const remove = (key: string) => setLines((ls) => ls.filter((l) => l.key !== key));
  const addCustom = () =>
    setLines((ls) => [...ls, { key: nextKey(), name: "", unit_label: "each", price: "", qty: "1", custom: true }]);

  /** Adds a product, or changes the quantity of the line it already has. delta 0 with amount = buy by amount. */
  const addProduct = (p: PickerProduct, delta: number, amount?: number) =>
    setLines((ls) => {
      const base = {
        product_id: p.id,
        name: p.name,
        unit_label: p.unit_label,
        unit_name: p.unit_name,
        image: p.image_url,
        price: String(p.price),
      };
      if (amount !== undefined) {
        return [...ls, { key: nextKey(), ...base, qty: "", amount: String(amount) }];
      }
      const i = ls.findIndex((l) => l.product_id === p.id && l.amount === undefined);
      if (i === -1) return delta > 0 ? [...ls, { key: nextKey(), ...base, qty: String(delta) }] : ls;
      const q = roundQty((num(ls[i].qty) || 0) + delta);
      if (q <= 0) return ls.filter((_, j) => j !== i);
      return ls.map((l, j) => (j === i ? { ...l, qty: String(q) } : l));
    });

  const subtotal = lines.reduce((s, l) => s + lineTotal(num(l.price) || 0, qtyOf(l) || 0), 0);
  const feeN = num(fee);
  const discN = discount.trim() === "" ? 0 : num(discount);
  const bad = lines.some((l) => !(num(l.price) >= 0) || !(qtyOf(l) > 0) || (!l.id && !l.product_id && !l.name.trim()));
  const total = subtotal + (feeN || 0) - (discN || 0);
  const discountTooBig = (discN || 0) > subtotal + (feeN || 0);

  const payload = JSON.stringify({
    items: lines.map((l) => ({
      id: l.id,
      product_id: l.product_id,
      name: l.name,
      unit_label: l.unit_label,
      unit_price: num(l.price),
      quantity: qtyOf(l),
    })),
    discount: discN,
    delivery_fee: Number.isNaN(feeN) ? null : feeN,
    note: note.trim() || null,
  });

  return (
    <ActionForm action={action} submit={submit} className="gap-4">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input type="hidden" name="payload" value={payload} />

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">
          Items in this order <span className="text-muted-foreground">({lines.length})</span>
        </h2>
        <ul className="flex flex-col gap-2">
          {lines.map((l) => (
            <LineRow key={l.key} line={l} patch={(p) => patch(l.key, p)} remove={() => remove(l.key)} />
          ))}
          {lines.length === 0 && (
            <li className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
              No items yet. Pick products below.
            </li>
          )}
        </ul>
      </section>

      <CatalogPicker catalog={catalog} lines={lines} onAdd={addProduct} />
      <button type="button" onClick={addCustom} className={btnCls("outline", "h-auto min-h-11 max-w-full whitespace-normal py-2 text-left")}>
        <Plus aria-hidden /> Add an item that is not in the shop
      </button>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Delivery fee (Rs)
          <input value={fee} onChange={(e) => setFee(e.target.value)} inputMode="decimal" className={inputCls} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Extra discount (Rs)
          <input
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            inputMode="decimal"
            placeholder="0"
            className={inputCls}
          />
        </label>
      </div>
      {paymentChoice && (
        <label className="flex flex-col gap-1 text-sm font-semibold">
          How will the customer pay?
          <select name="payment_method" defaultValue="cod" className={inputCls}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {noteLabel}
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={inputCls} />
      </label>

      <dl className="grid grid-cols-2 gap-1 rounded-xl border bg-card p-3 text-sm">
        <dt>Items</dt>
        <dd className="text-right tabular-nums">{formatPrice(subtotal)}</dd>
        <dt>Delivery</dt>
        <dd className="text-right tabular-nums">{formatPrice(feeN || 0)}</dd>
        {(discN || 0) > 0 && (
          <>
            <dt>Discount</dt>
            <dd className="text-right tabular-nums">− {formatPrice(discN || 0)}</dd>
          </>
        )}
        <dt className="text-base font-bold">Customer pays</dt>
        <dd className="text-right text-base font-bold tabular-nums">{formatPrice(Math.max(0, total))}</dd>
      </dl>
      {(bad || Number.isNaN(feeN) || Number.isNaN(discN) || discountTooBig) && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {discountTooBig
            ? "The discount is more than the whole bill."
            : "Check the numbers: every item needs a quantity (or amount) above 0 and a price. Custom items also need a name."}
        </p>
      )}
    </ActionForm>
  );
}

/** One line of the order: change quantity (or Rs amount) and price, or remove it. */
function LineRow({ line: l, patch, remove }: { line: Line; patch: (p: Partial<Line>) => void; remove: () => void }) {
  const q = qtyOf(l);
  return (
    <li className="rounded-xl border bg-card p-3">
      <div className="flex items-start gap-3">
        {!l.custom &&
          (l.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- small resized WebP from Supabase Storage
            <img src={l.image} alt="" className="size-12 shrink-0 rounded-lg bg-muted object-contain" />
          ) : (
            <div aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-2xl">
              🛒
            </div>
          ))}
        <div className="min-w-0 flex-1">
          {l.custom ? (
            <input
              value={l.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="Item name"
              maxLength={120}
              aria-label="Item name"
              className={inputCls}
            />
          ) : (
            <p className="font-semibold leading-snug">
              {l.name} <span className="text-sm font-normal text-muted-foreground">· {l.unit_label}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={remove}
          aria-label={`Remove ${l.name || "item"}`}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-destructive/50 text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-3 items-end gap-2">
        {l.amount !== undefined ? (
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Amount (Rs worth)
            <input
              value={l.amount}
              onChange={(e) => patch({ amount: e.target.value })}
              inputMode="decimal"
              className={inputCls}
            />
          </label>
        ) : (
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Qty{l.custom ? "" : ` (${l.unit_name || l.unit_label})`}
            <input value={l.qty} onChange={(e) => patch({ qty: e.target.value })} inputMode="decimal" className={inputCls} />
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs font-semibold">
          Price (Rs)
          <input
            value={l.price}
            onChange={(e) => patch({ price: e.target.value })}
            inputMode="decimal"
            placeholder="0"
            className={inputCls}
          />
        </label>
        <p className="pb-2 text-right text-sm font-bold tabular-nums">{formatPrice(lineTotal(num(l.price) || 0, q || 0))}</p>
      </div>
      {l.amount !== undefined && q > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          About {formatQty(q, l.unit_name || null)} ·{" "}
          <button type="button" className="font-semibold text-primary underline" onClick={() => patch({ amount: undefined, qty: String(q) })}>
            change to quantity
          </button>
        </p>
      )}
      {l.custom && (
        <label className="mt-2 flex flex-col gap-1 text-xs font-semibold">
          Unit (kg, dozen, packet…)
          <input
            value={l.unit_label}
            onChange={(e) => patch({ unit_label: e.target.value })}
            maxLength={40}
            className={inputCls + " max-w-40"}
          />
        </label>
      )}
    </li>
  );
}

/** The shop, as the customer sees it: search, category chips and product tiles with + / − and "buy by Rs". */
function CatalogPicker({
  catalog,
  lines,
  onAdd,
}: {
  catalog: PickerProduct[];
  lines: Line[];
  onAdd: (p: PickerProduct, delta: number, amount?: number) => void;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const cats = useMemo(() => [...new Set(catalog.map((p) => p.category))], [catalog]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return catalog.filter(
      (p) =>
        (!cat || p.category === cat) &&
        (!s || p.name.toLowerCase().includes(s) || (p.name_urdu ?? "").includes(s) || p.unit_label.toLowerCase().includes(s)),
    );
  }, [catalog, q, cat]);

  return (
    <section className="flex flex-col gap-3 rounded-2xl border-2 border-primary/30 bg-secondary/40 p-3">
      <h2 className="text-lg font-bold">Add items</h2>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} // Enter must not save the whole order
          placeholder="Search products (English or Urdu)"
          autoComplete="off"
          className={inputCls + " h-11 pl-9"}
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {[null, ...cats].map((c) => (
          <button
            key={c ?? "all"}
            type="button"
            onClick={() => setCat(c)}
            className={cn(
              "h-9 shrink-0 rounded-full border-2 px-3 text-sm font-semibold whitespace-nowrap",
              cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50",
            )}
          >
            {c ?? "All"}
          </button>
        ))}
      </div>
      <div className="max-h-[70vh] overflow-y-auto rounded-xl">
        {shown.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">No product found. Use “Add an item that is not in the shop”.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 min-[340px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((p) => (
              <ProductTile key={p.id} p={p} lines={lines} onAdd={onAdd} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function ProductTile({
  p,
  lines,
  onAdd,
}: {
  p: PickerProduct;
  lines: Line[];
  onAdd: (p: PickerProduct, delta: number, amount?: number) => void;
}) {
  const [byRs, setByRs] = useState(false);
  const [rs, setRs] = useState("");
  const qtyLine = lines.find((l) => l.product_id === p.id && l.amount === undefined);
  const amountLines = lines.filter((l) => l.product_id === p.id && l.amount !== undefined);
  const inOrder = !!qtyLine || amountLines.length > 0;
  const addRs = () => {
    const a = num(rs);
    if (a > 0) {
      onAdd(p, 0, a);
      setRs("");
      setByRs(false);
    }
  };

  return (
    <li
      className={cn(
        "flex flex-col gap-2 rounded-xl border-2 bg-card p-2",
        inOrder ? "border-primary" : "border-transparent",
      )}
    >
      {p.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- small resized WebP from Supabase Storage
        <img src={p.image_url} alt="" loading="lazy" className="aspect-square w-full rounded-lg bg-muted object-contain" />
      ) : (
        <div aria-hidden className="flex aspect-square w-full items-center justify-center rounded-lg bg-secondary text-4xl">
          {p.icon ?? "🛒"}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm leading-snug font-semibold">{p.name}</p>
        <p className="text-xs text-muted-foreground">
          {formatPrice(p.price)} / {p.unit_label}
        </p>
        {!p.in_stock && <p className="text-xs font-semibold text-amber-700">Out of stock</p>}
        {amountLines.map((l) => (
          <p key={l.key} className="text-xs font-semibold text-primary">
            ✓ Rs {l.amount} worth
          </p>
        ))}
      </div>

      {byRs ? (
        <div className="flex gap-1">
          <input
            value={rs}
            onChange={(e) => setRs(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addRs();
              }
            }}
            inputMode="numeric"
            placeholder="Rs"
            autoFocus
            aria-label={`Amount in rupees for ${p.name}`}
            className={inputCls + " h-10 min-w-0 px-2"}
          />
          <button type="button" onClick={addRs} className={btnCls("primary", "h-10 shrink-0 px-2.5")}>
            Add
          </button>
          <button type="button" onClick={() => setByRs(false)} aria-label="Close" className={btnCls("outline", "h-10 shrink-0 px-2")}>
            <X />
          </button>
        </div>
      ) : (
        <div className="flex gap-1">
          {qtyLine ? (
            <div className="flex h-10 flex-1 items-center justify-between rounded-xl bg-primary text-primary-foreground">
              <button
                type="button"
                onClick={() => onAdd(p, -p.step)}
                aria-label={`One less ${p.name}`}
                className="flex size-10 items-center justify-center rounded-xl active:bg-black/10"
              >
                <Minus className="size-4" />
              </button>
              <span className="text-sm font-bold whitespace-nowrap tabular-nums">{formatQty(num(qtyLine.qty) || 0, p.unit_name || null)}</span>
              <button
                type="button"
                onClick={() => onAdd(p, p.step)}
                aria-label={`One more ${p.name}`}
                className="flex size-10 items-center justify-center rounded-xl active:bg-black/10"
              >
                <Plus className="size-4" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => onAdd(p, p.step)} className={btnCls("primary", "h-10 min-w-0 flex-1 gap-1 px-2")}>
              <Plus /> Add
            </button>
          )}
          {p.byAmount && (
            <button
              type="button"
              onClick={() => setByRs(true)}
              className={btnCls("outline", "h-10 shrink-0 px-2.5")}
              title="Buy by amount (Rs)"
            >
              Rs
            </button>
          )}
        </div>
      )}
    </li>
  );
}
