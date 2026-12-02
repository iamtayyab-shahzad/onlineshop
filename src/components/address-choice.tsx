"use client";

import { useRef, useState } from "react";
import { MapPinPlus } from "lucide-react";
import { addAddressAtCheckout } from "@/app/(shop)/account/actions";
import { Field } from "@/components/form";
import { LocationPicker, type Loc } from "@/components/location-picker";
import type { Address } from "@/lib/account";

/**
 * "Where should we deliver?": the customer's saved addresses, or "a different address" typed right here
 * (with the option to share the exact location instead of typing a village). Used by the checkout and
 * by the voice / photo orders.
 */
export function useAddressChoice({
  addresses,
  selectedAddressId,
  defaults,
}: {
  addresses: Address[];
  selectedAddressId: string | null;
  defaults: { name: string; phone: string };
}) {
  // "new" = the customer is typing another address right here.
  const [addressId, setAddressId] = useState<string>(selectedAddressId ?? "new");
  const [name, setName] = useState(defaults.name);
  const [phone, setPhone] = useState(defaults.phone);
  const [area, setArea] = useState("");
  const [line, setLine] = useState("");
  const [landmark, setLandmark] = useState("");
  const [loc, setLoc] = useState<Loc | null>(null);
  // An address typed here is saved once; trying again reuses it.
  const created = useRef<{ key: string; id: string } | null>(null);

  /** The id of the address to deliver to: the chosen saved one, or the new one saved just now. */
  async function resolve(): Promise<{ id: string } | { error: string }> {
    if (addressId !== "new") return { id: addressId };
    const key = JSON.stringify([name, phone, area, line, landmark, loc]);
    if (created.current?.key === key) return { id: created.current.id };
    const fd = new FormData();
    fd.set("label", "Other");
    fd.set("recipient_name", name);
    fd.set("phone", phone);
    fd.set("area", loc ? "" : area);
    fd.set("address_line", line);
    fd.set("landmark", landmark);
    if (loc) {
      fd.set("latitude", String(loc.lat));
      fd.set("longitude", String(loc.lng));
      fd.set("location_accuracy_m", loc.acc == null ? "" : String(loc.acc));
    }
    const added = await addAddressAtCheckout(fd);
    if ("error" in added) return added;
    created.current = { key, id: added.id };
    return { id: added.id };
  }

  return { addresses, addressId, setAddressId, name, setName, phone, setPhone, area, setArea, line, setLine, landmark, setLandmark, loc, setLoc, resolve };
}

export type AddressChoiceState = ReturnType<typeof useAddressChoice>;

export function AddressChoice({ choice }: { choice: AddressChoiceState }) {
  const c = choice;
  return (
    <div className="flex flex-col gap-2">
      {c.addresses.map((a) => (
        <label
          key={a.id}
          className="flex items-start gap-2.5 rounded-xl border-2 bg-card px-3 py-2.5 text-sm has-checked:border-primary has-checked:bg-secondary"
        >
          <input
            type="radio"
            name="address"
            checked={c.addressId === a.id}
            onChange={() => c.setAddressId(a.id)}
            className="mt-0.5 size-4 accent-primary"
          />
          <span className="min-w-0">
            <span className="block font-semibold">
              {a.label} · {a.recipient_name}
            </span>
            <span className="block">
              {a.address_line}, {a.area}
            </span>
            {a.landmark && <span className="block text-muted-foreground">Near: {a.landmark}</span>}
            {a.latitude != null && <span className="block text-xs font-medium text-primary">📍 Map location saved</span>}
          </span>
        </label>
      ))}

      {c.addresses.length > 0 && (
        <label className="flex items-center gap-2.5 rounded-xl border-2 border-dashed bg-card px-3 py-2.5 text-sm font-semibold has-checked:border-solid has-checked:border-primary has-checked:bg-secondary">
          <input
            type="radio"
            name="address"
            checked={c.addressId === "new"}
            onChange={() => c.setAddressId("new")}
            className="size-4 accent-primary"
          />
          <MapPinPlus className="size-4 text-primary" aria-hidden />
          Another address, or share my location
        </label>
      )}

      {c.addressId === "new" && (
        <div className="flex flex-col gap-3 rounded-xl border-2 border-primary/40 bg-card p-3">
          <LocationPicker initial={null} onChange={c.setLoc} compact />
          {!c.loc && (
            <Field
              compact
              label="Area / village"
              name="n-area"
              required
              maxLength={80}
              autoComplete="off"
              placeholder="e.g. Musa Khel Bazar, or your wanda"
              value={c.area}
              onChange={(e) => c.setArea(e.target.value)}
            />
          )}
          <Field
            compact
            label={c.loc ? "House or landmark (optional)" : "House, street and full address"}
            name="n-line"
            multiline
            rows={2}
            required={!c.loc}
            maxLength={300}
            placeholder="e.g. House 12, near the main road"
            value={c.line}
            onChange={(e) => c.setLine(e.target.value)}
          />
          <Field
            compact
            label="Nearby landmark (optional)"
            name="n-landmark"
            maxLength={150}
            placeholder="e.g. Near Al-Noor Mosque"
            value={c.landmark}
            onChange={(e) => c.setLandmark(e.target.value)}
          />
          <Field
            compact
            label="Receiver’s name"
            name="n-name"
            required
            maxLength={80}
            autoComplete="name"
            value={c.name}
            onChange={(e) => c.setName(e.target.value)}
          />
          <Field
            compact
            label="Receiver’s mobile number"
            name="n-phone"
            type="tel"
            inputMode="tel"
            required
            maxLength={20}
            autoComplete="tel"
            placeholder="0300 1234567"
            value={c.phone}
            onChange={(e) => c.setPhone(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">This address is also saved in My addresses for next time.</p>
        </div>
      )}
    </div>
  );
}
