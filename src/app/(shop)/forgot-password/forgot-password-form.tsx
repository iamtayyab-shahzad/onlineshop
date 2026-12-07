"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Phone } from "lucide-react";
import { forgotPassword } from "@/app/phone-actions";
import { CodeInput } from "@/components/code-input";
import { Field, FormError, FormSuccess, SubmitButton } from "@/components/form";

/**
 * Step 1: mobile number → code on WhatsApp.
 * Step 2: code + new password → signed in. Every other phone signed in to this account is signed out.
 */
export function ForgotPasswordForm({ next, supportPhone }: { next: string; supportPhone: string | null }) {
  const [state, action] = useActionState(forgotPassword, null);
  const [showPassword, setShowPassword] = useState(false);
  // "Use a different number" goes back to step 1 without asking the server.
  const [restart, setRestart] = useState(false);
  const step = !restart && state?.step === "code" ? "code" : "phone";
  const phone = state?.phone ?? "";
  const nextQuery = next !== "/account" ? `?next=${encodeURIComponent(next)}` : "";

  const help = supportPhone && (
    <a
      href={`tel:${supportPhone.replace(/[^\d+]/g, "")}`}
      className="flex items-center gap-2 text-base font-semibold text-primary underline"
    >
      <Phone className="size-5" aria-hidden />
      No WhatsApp? Call us: {supportPhone}
    </a>
  );

  if (step === "phone") {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-base text-muted-foreground">
          Enter the mobile number you signed up with. We will send a code on WhatsApp, then you choose a new password.
        </p>
        <form
          action={(fd) => {
            setRestart(false);
            action(fd);
          }}
          className="flex flex-col gap-4"
          noValidate
        >
          <input type="hidden" name="intent" value="send" />
          <FormError message={restart ? null : state?.error} />
          <Field
            label="Mobile number"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={20}
            defaultValue={phone}
            placeholder="0300 1234567"
          />
          <SubmitButton pendingText="Sending code…">Send code on WhatsApp</SubmitButton>
        </form>
        <div className="flex flex-col gap-3 border-t pt-4">
          {help}
          <p className="text-base">
            Remembered it?{" "}
            <Link href={`/login${nextQuery}`} className="font-semibold text-primary underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-2xl border-2 bg-card p-3">
        <p className="min-w-0 flex-1 text-base">
          <span className="block text-sm text-muted-foreground">Code sent to WhatsApp</span>
          <strong className="text-lg whitespace-nowrap">{phone}</strong>
        </p>
        <button
          type="button"
          onClick={() => setRestart(true)}
          className="flex h-11 shrink-0 items-center rounded-xl border-2 border-primary px-4 text-base font-semibold text-primary active:bg-secondary"
        >
          Change number
        </button>
      </div>
      <FormSuccess message={state?.ok} />
      <FormError message={state?.error} />

      <form action={action} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="intent" value="finish" />
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="next" value={next} />
        <CodeInput autoFocus />
        <div className="flex flex-col gap-2">
          <Field
            label="New password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={6}
            maxLength={72}
            hint="At least 6 letters or numbers. Do not use your bank or JazzCash PIN."
          />
          <label className="flex h-11 items-center gap-3 text-base">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
              className="size-5 accent-primary"
            />
            Show password
          </label>
        </div>
        <SubmitButton pendingText="Saving…">Save new password</SubmitButton>
      </form>

      <form action={action} className="flex flex-col gap-3 border-t pt-4">
        <input type="hidden" name="intent" value="send" />
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="resend" value="1" />
        <p className="text-base">Code not here after 1 minute?</p>
        <SubmitButton variant="outline" pendingText="Sending code…">
          Send code again
        </SubmitButton>
      </form>

      {help && <div className="flex flex-col gap-3 border-t pt-4">{help}</div>}
    </div>
  );
}
