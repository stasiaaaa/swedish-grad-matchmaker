import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
export type OfficePin = {
  city: string;
  lat: number;
  lng: number;
  company: string;
  jobs: { id: string; title: string }[];
};
export default function OfficeMap({
  pins,
  select,
}: {
  pins: OfficePin[];
  select: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const fitted = useRef(false);
  const onSelect = useRef(select);
  onSelect.current = select;
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current).setView([58.8, 15.8], 6);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      fitted.current = false;
    };
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = L.layerGroup().addTo(map);
    const groups = new Map<string, OfficePin[]>();
    for (const p of pins) {
      const key = p.lat + "," + p.lng;
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    for (const group of groups.values()) {
      const first = group[0]!;
      const popup = document.createElement("div");
      for (const p of group) {
        const title = document.createElement("strong");
        title.textContent = p.company + " · " + p.city;
        popup.append(title);
        for (const j of p.jobs) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "block text-primary";
          b.textContent = j.title;
          b.onclick = () => onSelect.current(j.id);
          popup.append(b);
        }
        popup.append(document.createElement("hr"));
      }
      L.marker([first.lat, first.lng], {
        title: group.map((p) => p.company).join(", "),
        icon: L.divIcon({
          className: "lp-office-pin",
          html: String(group.length),
          iconSize: [28, 28],
        }),
      })
        .addTo(markers)
        .bindPopup(popup);
    }
    if (pins.length && !fitted.current) {
      fitted.current = true;
      map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), {
        maxZoom: 11,
        padding: [24, 24],
      });
    }
    return () => {
      markers.remove();
    };
  }, [pins]);
  return (
    <div
      ref={ref}
      aria-label="Map of company office locations"
      className="relative z-0 h-80 rounded-xl border"
    />
  );
}
