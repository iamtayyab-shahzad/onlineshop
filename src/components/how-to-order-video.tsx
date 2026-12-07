"use client";

import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import { HOW_TO_ORDER_VIDEO_ID } from "@/lib/site";

/**
 * "How to order" video. Nothing from YouTube loads until the customer taps (the page stays fast);
 * then the video plays full screen over the page, and ✕ (or the phone's back button) returns them
 * to exactly where they were. YouTube lowers the quality by itself on slow internet.
 */
export function HowToOrderVideo({ variant = "slim" }: { variant?: "slim" | "card" }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    // The phone's back button closes the video instead of leaving the page.
    window.history.pushState({ howToVideo: true }, "");
    const onPop = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && window.history.back();
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  const close = () => window.history.back();

  return (
    <>
      {variant === "slim" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-12 w-full items-center gap-3 rounded-xl border-2 border-primary/40 bg-card px-3 py-2 text-left active:bg-secondary"
        >
          <span aria-hidden className="flex h-9 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600">
            <Play className="size-5 fill-white text-white" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-base font-bold">How to order? Watch the video</span>
            <span lang="ur" dir="rtl" className="block text-sm text-muted-foreground">
              آرڈر کیسے کریں؟ ویڈیو دیکھیں
            </span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Play the video: how to order"
          className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-black"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- small YouTube preview picture */}
          <img
            src={`https://i.ytimg.com/vi/${HOW_TO_ORDER_VIDEO_ID}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="size-full object-cover opacity-90"
          />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/25 text-white">
            <span aria-hidden className="flex h-14 w-20 items-center justify-center rounded-2xl bg-red-600 shadow-lg">
              <Play className="size-8 fill-white text-white" />
            </span>
            <span className="rounded-full bg-black/60 px-3 py-1 text-base font-bold">
              How to order · <span lang="ur">آرڈر کیسے کریں</span>
            </span>
          </span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Video: how to order"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-3"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            className="absolute top-3 right-3 flex h-12 items-center gap-1.5 rounded-full bg-white px-4 text-base font-bold text-black"
          >
            <X className="size-5" aria-hidden /> Close
          </button>
          <div className="aspect-video w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${HOW_TO_ORDER_VIDEO_ID}?autoplay=1&rel=0&playsinline=1&modestbranding=1`}
              title="How to order from Online Karyana"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="size-full rounded-xl bg-black"
            />
          </div>
          <p className="mt-3 text-center text-sm text-white/70">
            Slow internet? Wait a moment, the video adjusts itself.
          </p>
        </div>
      )}
    </>
  );
}
