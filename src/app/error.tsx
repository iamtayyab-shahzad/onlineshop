"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[page error]", error.digest ?? "", error.message);
  }, [error]);

  return (
    <div className="rounded-2xl bg-muted p-8 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-lg text-muted-foreground">Please try again. If it keeps happening, call us and we will help.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex h-12 items-center rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}
