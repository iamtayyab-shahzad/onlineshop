"use client";

import { useActionState } from "react";
import { markPhoneVerified, setCustomerPassword } from "@/app/admin/_actions/customers";

/** Help for a customer who phoned the shop: confirm their number, or give them a temporary password. */
export function CustomerAccess({ userId, verified }: { userId: string; verified: boolean }) {
  const [markState, mark, marking] = useActionState(markPhoneVerified, null);
  const [pwState, setPw, saving] = useActionState(setCustomerPassword, null);

  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold text-primary">Help sign in</summary>
      <div className="mt-2 flex w-64 flex-col gap-3 rounded-lg border bg-card p-3">
        {!verified && (
          <form action={mark} className="flex flex-col gap-1">
            <input type="hidden" name="user_id" value={userId} />
            <p className="text-muted-foreground">Only if you are sure this number belongs to them.</p>
            <button
              disabled={marking}
              className="h-9 rounded-lg border-2 px-3 font-semibold disabled:opacity-60"
            >
              {marking ? "Saving…" : "Mark number checked"}
            </button>
            {markState?.error && <p className="text-destructive">{markState.error}</p>}
            {markState?.ok && <p className="text-primary">{markState.ok}</p>}
          </form>
        )}
        <form action={setPw} className="flex flex-col gap-1">
          <input type="hidden" name="user_id" value={userId} />
          <label htmlFor={`pw-${userId}`} className="font-semibold">
            Set a new password
          </label>
          <input
            id={`pw-${userId}`}
            name="password"
            type="text"
            autoComplete="off"
            minLength={6}
            maxLength={72}
            required
            placeholder="At least 6 letters or numbers"
            className="h-9 rounded-lg border-2 px-2"
          />
          <button
            disabled={saving}
            className="h-9 rounded-lg bg-primary px-3 font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save password"}
          </button>
          <p className="text-muted-foreground">They are signed out on every phone and use this password next.</p>
          {pwState?.error && <p className="text-destructive">{pwState.error}</p>}
          {pwState?.ok && <p className="text-primary">{pwState.ok}</p>}
        </form>
      </div>
    </details>
  );
}
