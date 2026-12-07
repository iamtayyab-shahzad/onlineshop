"use client";

import { useActionState, useState } from "react";
import { Field, FormError, SubmitButton, UrLabel } from "@/components/form";
import type { Address } from "@/lib/account";
import { LocationPicker } from "@/components/location-picker";
import { saveAddress } from "../actions";

export function AddressForm({
  address,
  defaults,
  next,
}: {
  address?: Address;
  defaults: { recipient_name: string; phone: string };
  next: string;
}) {
  const [state, action] = useActionState(saveAddress, null);
  const [hasLoc, setHasLoc] = useState(address?.latitude != null);
  return (
    <form action={action} className="flex flex-col gap-4">
      {address && <input type="hidden" name="id" value={address.id} />}
      <input type="hidden" name="next" value={next} />
      <FormError message={state?.error} />

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-base font-semibold">Save as</legend>
        <div className="flex gap-2">
          {["Home", "Office", "Other"].map((l) => (
            <label
              key={l}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 text-base font-medium has-checked:border-primary has-checked:bg-secondary"
            >
              <input
                type="radio"
                name="label"
                value={l}
                defaultChecked={(address?.label ?? "Home") === l}
                className="size-4 accent-primary"
              />
              {l}
            </label>
          ))}
        </div>
      </fieldset>

      {/* Receiver = the customer: their own name and number are sent without asking. */}
      <input type="hidden" name="recipient_name" value={address?.recipient_name ?? defaults.recipient_name} />
      <input type="hidden" name="phone" value={address?.phone ?? defaults.phone} />
      {address?.landmark && <input type="hidden" name="landmark" value={address.landmark} />}
      <Field
        label={<UrLabel en={hasLoc ? "Area / village (optional)" : "Area / village"} ur="محلہ یا وانڈا" />}
        name="area"
        required={!hasLoc}
        maxLength={80}
        placeholder="e.g. Musa Khel Bazar, or your wanda"
        defaultValue={address?.area === "Shared location" ? "" : address?.area}
      />
      <Field
        label={<UrLabel en={hasLoc ? "Full address (optional)" : "Full address"} ur="مکمل ایڈریس" />}
        name="address_line"
        multiline
        rows={3}
        required={!hasLoc}
        maxLength={300}
        placeholder="e.g. House 12, Street 4, near the mosque"
        defaultValue={address?.address_line === "Shared map location" ? "" : address?.address_line}
      />
      <LocationPicker
        initial={
          address?.latitude != null && address.longitude != null
            ? { lat: address.latitude, lng: address.longitude, acc: address.location_accuracy_m }
            : null
        }
        onChange={(l) => setHasLoc(l != null)}
      />
      {!address?.is_default && (
        <label className="flex min-h-12 items-center gap-3 text-base">
          <input type="checkbox" name="is_default" className="size-5 accent-primary" />
          Use this as my main address
        </label>
      )}
      <SubmitButton pendingText="Saving…">Save address</SubmitButton>
    </form>
  );
}
