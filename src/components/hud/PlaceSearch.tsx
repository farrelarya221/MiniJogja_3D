"use client";

import { useMemo, useState } from "react";
import { PLACES, STOPS } from "@/lib/transit/network";

export interface PlaceItem {
  kind: "stop" | "place";
  id: string;
  name: string;
  lng: number;
  lat: number;
}

const ALL: PlaceItem[] = [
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
    if (!t) return [];
    return ALL.filter((p) => p.name.toLowerCase().includes(t)).slice(0, 6);
  }, [q]);

  return (
    <div className={`relative ${className}`}>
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
        className="glass w-full px-4 py-2.5 text-[14px] outline-none placeholder:text-[var(--text-muted)]"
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
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-white/10"
              >
                <span aria-hidden>{r.kind === "stop" ? "🚉" : "📍"}</span>
                <span>{r.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
