"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, RotateCw, Trash2 } from "lucide-react";
import { LocationMap } from "@/components/location-map";

export type Loc = { lat: number; lng: number; acc: number | null };

/** Stop listening once the phone is this sure (metres), or after this long. */
const GOOD_ENOUGH_M = 25;
const LISTEN_MS = 12_000;

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

const ERRORS: Record<number, string> = {
  1: "Location is blocked for this app. Tap the lock 🔒 next to the web address (in the app: hold the app icon → App info → Permissions → Location) and choose Allow. Then tap the button again.",
  2: "Your phone’s Location is off. Swipe down from the top of the screen, turn on Location, then tap the button again.",
  3: "Your location could not be found in time. Go near a window or outside and tap the button again.",
};

/**
 * "Use my current location" for an address: reads the phone's GPS (the customer must allow it once),
 * shows the spot on a map and lets them drag the pin to their door. Sends hidden fields with the form.
 */
export function LocationPicker({
  initial,
  onChange,
  compact,
}: {
  initial: Loc | null;
  /** Smaller map and button, for the checkout. */
  compact?: boolean;
  /** For forms that are not a <form> (the checkout): called whenever the pin changes. */
  onChange?: (loc: Loc | null) => void;
}) {
  const [loc, setLoc] = useState<Loc | null>(initial);
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  });
  useEffect(() => {
    report.current?.(loc);
  }, [loc]);
  const [finding, setFinding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watch = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function stop() {
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    if (timer.current) clearTimeout(timer.current);
    watch.current = null;
    timer.current = null;
    setFinding(false);
  }
  // Leaving the page stops the GPS.
  useEffect(
    () => () => {
      if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function find() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setError("This phone cannot share its location here. Please type your address carefully instead.");
      return;
    }
    stop();
    setError(null);
    setFinding(true);
    let best: Loc | null = null;
    // Phones often give a rough position first and a GPS one a few seconds later: keep the best one.
    // The "stop listening" timer starts only when the first reading arrives, so the time the customer
    // spends on the "Allow location?" question (and the GPS warming up the first time) never counts.
    const begin = (precise: boolean) => {
      watch.current = navigator.geolocation.watchPosition(
        (p) => {
          const next = { lat: round6(p.coords.latitude), lng: round6(p.coords.longitude), acc: Math.round(p.coords.accuracy) };
          if (!best || (next.acc ?? Infinity) <= (best.acc ?? Infinity)) {
            best = next;
            setLoc(next);
          }
          if (next.acc <= GOOD_ENOUGH_M) {
            stop();
          } else if (!timer.current) {
            timer.current = setTimeout(stop, LISTEN_MS);
          }
        },
        (e) => {
          // GPS too slow to warm up (first time): quietly try the faster, rougher network position.
          if (e.code === 3 && !best && precise) {
            if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
            begin(false);
            return;
          }
          if (!best) setError(ERRORS[e.code] ?? ERRORS[3]);
          stop();
        },
        precise
          ? { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
          : { enableHighAccuracy: false, timeout: 20_000, maximumAge: 60_000 },
      );
    };
    begin(true);
  }

  const rough = loc?.acc != null && loc.acc > 100;

  return (
    <div className="flex flex-col gap-2">
      <p className={compact ? "text-sm font-semibold" : "text-base font-semibold"}>
        Share location on map (optional){" "}
        <span lang="ur" dir="rtl" className="font-normal text-muted-foreground">
          · نقشے پر لوکیشن
        </span>
      </p>
      {loc && (
        <>
          <input type="hidden" name="latitude" value={loc.lat} />
          <input type="hidden" name="longitude" value={loc.lng} />
          <input type="hidden" name="location_accuracy_m" value={loc.acc ?? ""} />
        </>
      )}

      {loc ? (
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-primary/60 bg-card p-2">
          <LocationMap
            lat={loc.lat}
            lng={loc.lng}
            className={compact ? "h-40 w-full overflow-hidden rounded-xl" : "h-56 w-full overflow-hidden rounded-xl"}
          />
          <p className="px-1 text-base" aria-live="polite">
            {finding ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Making it more exact…
              </span>
            ) : (
              <>
                <MapPin className="mr-1 inline size-4 text-primary" aria-hidden />
                Location saved
                {loc.acc != null ? ` (within about ${loc.acc} m)` : ""}. Not at your door? Tap <strong>Find again</strong>.
              </>
            )}
          </p>
          {rough && !finding && (
            <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
              This is not very exact. Go outside or near a window and tap “Find again”.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={find}
              disabled={finding}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-base font-semibold active:bg-secondary disabled:opacity-60"
            >
              <RotateCw className="size-4" aria-hidden /> Find again
            </button>
            <button
              type="button"
              onClick={() => {
                stop();
                setLoc(null);
              }}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-base font-semibold text-destructive active:bg-secondary"
            >
              <Trash2 className="size-4" aria-hidden /> Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={find}
          disabled={finding}
          className={`flex items-center justify-center gap-3 rounded-xl border-2 border-primary bg-secondary px-3 py-2 text-left active:opacity-80 disabled:opacity-70 ${compact ? "min-h-13" : "min-h-16"}`}
        >
          {finding ? (
            <Loader2 className="size-7 shrink-0 animate-spin text-primary" aria-hidden />
          ) : (
            <LocateFixed className="size-7 shrink-0 text-primary" aria-hidden />
          )}
          <span className="flex-1">
            <span className={`block leading-tight font-bold text-primary ${compact ? "text-base" : "text-lg"}`}>
              {finding ? "Finding your location…" : "Use my current location"}
            </span>
            <span className="block text-sm text-muted-foreground">
              {finding ? "If your phone asks, tap Allow." : "Tap only when you are at this address."}
            </span>
          </span>
        </button>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-base text-amber-900">
          {error}
        </p>
      )}
      {!loc && !error && (
        <p className="text-sm text-muted-foreground">It helps our rider reach your door. You can skip it.</p>
      )}
    </div>
  );
}
