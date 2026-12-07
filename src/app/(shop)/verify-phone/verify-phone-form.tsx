"use client";

import { useActionState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { checkVerifyCode, sendVerifyCode } from "@/app/phone-actions";
import { changeNumber } from "@/app/auth-actions";
import { CodeInput } from "@/components/code-input";
import { FormError, FormSuccess, SubmitButton } from "@/components/form";

export function VerifyPhoneForm({
  next,
  phone,
  sent,
  supportPhone,
}: {
  next: string;
  phone: string;
  /** A code was already sent while signing in / signing up. */
  sent: boolean;
  supportPhone: string | null;
}) {
  const [checkState, check] = useActionState(checkVerifyCode, null);
  const [sendState, send] = useActionState(sendVerifyCode, null);
  const codeOnTheWay = sent || !!sendState?.ok;

  return (
    <div className="flex flex-col gap-5">
      <ChangeNumber phone={phone} next={next} />
      <div className="flex gap-3 rounded-2xl bg-secondary p-4">
        <MessageCircle className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
        <p className="text-base">
          {codeOnTheWay ? (
            <>
              We sent a 6-digit code to WhatsApp <strong className="whitespace-nowrap">{phone}</strong>. It can take a
              minute to arrive.
            </>
          ) : (
            <>
              Press <strong>Send code</strong> and we will send a 6-digit code to WhatsApp{" "}
              <strong className="whitespace-nowrap">{phone}</strong>.
            </>
          )}
        </p>
      </div>

      {!codeOnTheWay && (
        <form action={send} className="flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <FormError message={sendState?.error} />
          <SubmitButton pendingText="Sending code…">Send code</SubmitButton>
        </form>
      )}

      <form action={check} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <FormError message={checkState?.error} />
        <CodeInput autoFocus={codeOnTheWay} />
        <SubmitButton pendingText="Checking…">Confirm</SubmitButton>
      </form>

      {codeOnTheWay && (
        <form action={send} className="flex flex-col gap-3 border-t pt-4">
          <input type="hidden" name="next" value={next} />
          <p className="text-base">Code not here after 1 minute?</p>
          <FormSuccess message={sendState?.ok} />
          <FormError message={sendState?.error} />
          <SubmitButton variant="outline" pendingText="Sending code…">
            Send code again
          </SubmitButton>
        </form>
      )}

      {supportPhone && (
        <div className="flex flex-col gap-3 border-t pt-4 text-base">
          <a
            href={`tel:${supportPhone.replace(/[^\d+]/g, "")}`}
            className="flex items-center gap-2 font-semibold text-primary underline"
          >
            <Phone className="size-5" aria-hidden />
            No WhatsApp on this number? Call us: {supportPhone}
          </a>
        </div>
      )}
    </div>
  );
}

/** The number the code goes to, with a big "Change number" button for a typing mistake. */
export function ChangeNumber({ phone, next }: { phone: string; next: string }) {
  return (
    <form action={changeNumber} className="flex items-center gap-3 rounded-2xl border-2 bg-card p-3">
      <input type="hidden" name="next" value={next} />
      <p className="min-w-0 flex-1 text-base">
        <span className="block text-sm text-muted-foreground">Your number</span>
        <strong className="text-lg whitespace-nowrap">{phone}</strong>
      </p>
      <button
        type="submit"
        className="flex h-11 shrink-0 items-center rounded-xl border-2 border-primary px-4 text-base font-semibold text-primary active:bg-secondary"
      >
        Change number
      </button>
    </form>
  );
}
