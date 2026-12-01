import { MapPinned } from "lucide-react";
import { mapsUrl } from "@/lib/maps";
import { cn } from "@/lib/utils";

/** "Open in Google Maps" button for an order or address with a saved map location. Renders nothing without one. */
export function MapLink({
  lat,
  lng,
  className,
  label = "Open in Google Maps",
}: {
  lat: number | null | undefined;
  lng: number | null | undefined;
  className?: string;
  label?: string;
}) {
  const href = mapsUrl(lat, lng);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-lg border-2 border-primary px-3 text-sm font-semibold text-primary active:bg-secondary",
        className,
      )}
    >
      <MapPinned className="size-4" aria-hidden />
      {label}
    </a>
  );
}
