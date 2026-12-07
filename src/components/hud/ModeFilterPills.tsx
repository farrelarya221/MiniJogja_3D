"use client";

import { MODE_LABEL } from "@/lib/format";
import { useTransitStore } from "@/store/useTransitStore";
import type { ModeFilter } from "@/types/transit";

const ITEMS: { key: ModeFilter; label: string; color: string }[] = [
  { key: "ALL", label: "Semua", color: "#64748b" },
  { key: "KRL", label: MODE_LABEL.KRL, color: "#E11D48" },
  { key: "KA_BANDARA", label: MODE_LABEL.KA_BANDARA, color: "#0284C7" },
  { key: "TRANSJOGJA", label: MODE_LABEL.TRANSJOGJA, color: "#10B981" },
];

export default function ModeFilterPills() {
  const filter = useTransitStore((s) => s.modeFilter);
  const setFilter = useTransitStore((s) => s.setModeFilter);
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filter moda">
      {ITEMS.map((it) => {
        const active = filter === it.key;
        return (
          <button
            key={it.key}
            onClick={() => setFilter(it.key)}
            aria-pressed={active}
            className="pill glass"
            style={active ? { background: it.color, color: "#fff", borderColor: it.color } : undefined}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
