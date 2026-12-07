"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { btnCls, type BtnVariant } from "@/components/admin/admin-ui";
import type { ActionState } from "@/lib/admin-types";

/**
 * A form that posts to an admin server action and shows its result.
 * `confirm` asks before submitting (used for anything destructive).
 */
export function ActionForm({
  action,
  children,
  submit,
  confirm: confirmText,
  danger,
  variant,
  className,
  inline,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children?: React.ReactNode;
  submit: React.ReactNode;
  confirm?: string;
  danger?: boolean;
  variant?: BtnVariant;
  className?: string;
  inline?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
      className={cn(inline ? "inline-flex flex-wrap items-center gap-2" : "flex flex-col gap-3", className)}
    >
      {children}
      <Submit variant={variant ?? (danger ? "danger" : "primary")}>{submit}</Submit>
      {state?.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm font-medium text-primary">
          {state.ok}
        </p>
      )}
    </form>
  );
}

function Submit({ children, variant }: { children: React.ReactNode; variant: BtnVariant }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={btnCls(variant)}>
      {pending ? "Please wait…" : children}
    </button>
  );
}

/** Copies text (e.g. the WhatsApp packing list) to the clipboard. */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={async (e) => {
        const btn = e.currentTarget;
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = "Copied ✓";
        } catch {
          btn.textContent = "Copy failed";
        }
        setTimeout(() => (btn.textContent = label), 2000);
      }}
      className={btnCls("outline")}
    >
      {label}
    </button>
  );
}
