"use client";

import { useActionState } from "react";
import { FormError, SubmitButton } from "@/components/form";
import { deleteMyAccount } from "./actions";

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteMyAccount, null);
  return (
    <form action={action} className="flex flex-col gap-4 rounded-2xl border-2 border-destructive/40 bg-card p-4">
      <FormError message={state?.error} />
      <label className="flex items-start gap-3 text-base">
        <input type="checkbox" name="confirm" value="yes" required className="mt-1 size-6 shrink-0 accent-primary" />
        <span>Yes, I want to permanently delete my account. I understand this cannot be undone.</span>
      </label>
      <SubmitButton pendingText="Deleting…">Delete my account</SubmitButton>
    </form>
  );
}
