/** Big box for the 6-digit WhatsApp code. Phones offer to paste the code from the message. */
export function CodeInput({ autoFocus }: { autoFocus?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="f-code" className="text-base font-semibold">
        6-digit code
      </label>
      <input
        id="f-code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        pattern="[0-9]{6}"
        required
        autoFocus={autoFocus}
        placeholder="______"
        className="h-16 w-full rounded-xl border-2 border-input bg-card px-4 text-center text-3xl font-bold tracking-[0.5em] outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/25"
      />
    </div>
  );
}
