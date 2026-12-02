"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

/** A green map pin drawn with CSS (no image files to host). Its tip sits on the exact point. */
const PIN_HTML =
  '<div style="width:30px;height:30px;background:#2f8a4c;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.45)"></div>';

/**
 * Small OpenStreetMap map with one pin (free, no API key). Pass `onMove` to let the pin be dragged or the map tapped;
 * without it the pin is fixed (the customer's GPS reading cannot be moved to a wrong place).
 * Leaflet is loaded only when a map is actually shown.
 */
export function LocationMap({
  lat,
  lng,
  onMove,
  className,
}: {
  lat: number;
  lng: number;
  onMove?: (lat: number, lng: number) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const start = useRef({ lat, lng });
  const onMoveRef = useRef(onMove);
  useEffect(() => {
    onMoveRef.current = onMove;
  });

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !box.current || map.current) return;
      const { lat: la, lng: ln } = start.current;
      const m = L.map(box.current, { scrollWheelZoom: false }).setView([la, ln], 17);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      const icon = L.divIcon({ className: "", html: PIN_HTML, iconSize: [30, 30], iconAnchor: [15, 37] });
      const pin = L.marker([la, ln], { draggable: !!onMoveRef.current, icon, title: "Your location" }).addTo(m);
      pin.on("dragend", () => {
        const p = pin.getLatLng();
        onMoveRef.current?.(p.lat, p.lng);
      });
      m.on("click", (e) => {
        if (!onMoveRef.current) return;
        pin.setLatLng(e.latlng);
        onMoveRef.current(e.latlng.lat, e.latlng.lng);
      });
      map.current = m;
      marker.current = pin;
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  // A new GPS reading moves the pin and the map.
  useEffect(() => {
    const pin = marker.current;
    if (!pin) return;
    const p = pin.getLatLng();
    if (Math.abs(p.lat - lat) > 1e-7 || Math.abs(p.lng - lng) > 1e-7) {
      pin.setLatLng([lat, lng]);
      map.current?.setView([lat, lng], Math.max(map.current.getZoom(), 17));
    }
  }, [lat, lng]);

  // `isolate` keeps Leaflet's own layers under the app's sticky header and bottom bar.
  return <div ref={box} className={className} style={{ isolation: "isolate" }} role="application" aria-label="Map" />;
}
