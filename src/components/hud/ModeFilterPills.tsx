"use client";

import type { ComponentType } from "react";
import { Bus, Layers, Plane, TrainFront } from "lucide-react";
import { MODE_LABEL } from "@/lib/format";
import { useTransitStore } from "@/store/useTransitStore";
import type { ModeFilter } from "@/types/transit";

const ITEMS: { key: ModeFilter; label: string; color: string; Icon: ComponentType<{ className?: string }> }[] = [
  { key: "ALL", label: "Semua", color: "#475569", Icon: Layers },
  { key: "KRL", label: MODE_LABEL.KRL, color: "#BE123C", Icon: TrainFront },
  { key: "KA_BANDARA", label: MODE_LABEL.KA_BANDARA, color: "#0369A1", Icon: Plane },
  { key: "TRANSJOGJA", label: MODE_LABEL.TRANSJOGJA, color: "#047857", Icon: Bus },
];

export default function ModeFilterPills() {
  const filter = useTransitStore((s) => s.modeFilter);
  const setFilter = useTransitStore((s) => s.setModeFilter);
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Filter moda">
      {ITEMS.map((it) => {
        const active = filter === it.key;
        const Icon = it.Icon;
        return (
          <button
            type="button"
            key={it.key}
            onClick={() => setFilter(it.key)}
            aria-pressed={active}
            className="pill glass flex items-center gap-1.5"
            style={active ? { background: it.color, color: "#fff", borderColor: it.color } : undefined}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
