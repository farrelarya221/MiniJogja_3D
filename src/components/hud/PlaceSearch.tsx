"use client";

import { useMemo, useState } from "react";
import { Landmark, MapPin, Search, TrainFront } from "lucide-react";
import { LANDMARKS, PLACES, STOPS } from "@/lib/transit/network";

export interface PlaceItem {
  kind: "stop" | "place" | "landmark";
  id: string;
  name: string;
  lng: number;
  lat: number;
}

const ALL: PlaceItem[] = [
  ...LANDMARKS.map((l) => ({ kind: "landmark" as const, id: l.id, name: l.name, lng: l.lng, lat: l.lat })),
  ...STOPS.map((s) => ({ kind: "stop" as const, id: s.id, name: s.name, lng: s.lng, lat: s.lat })),
  ...PLACES.map((p) => ({ kind: "place" as const, id: p.id, name: p.name, lng: p.lng, lat: p.lat })),
];

export default function PlaceSearch({
  placeholder,
  onPick,
  value,
  className = "",
}: {
  placeholder: string;
  onPick: (p: PlaceItem) => void;
  value?: string;
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return ALL.slice(0, 5);
    return ALL.filter((p) => p.name.toLowerCase().includes(t)).slice(0, 6);
  }, [q]);

  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" />
      <input
        value={open ? q : (value ?? q)}
        onFocus={() => {
          setOpen(true);
          setQ("");
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="glass w-full py-2.5 pl-9 pr-4 text-[13.5px] outline-none placeholder:text-[var(--text-muted)]"
      />
      {open && results.length > 0 && (
        <ul className="glass absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden p-1">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(r);
                  setQ("");
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-white/10"
              >
                {r.kind === "stop" ? (
                  <TrainFront className="h-4 w-4 shrink-0 text-[#06B6D4]" />
                ) : r.kind === "landmark" ? (
                  <Landmark className="h-4 w-4 shrink-0 text-[#F59E0B]" />
                ) : (
                  <MapPin className="h-4 w-4 shrink-0 opacity-70" />
                )}
                <span className="truncate">{r.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
