"use client";

import { Route } from "lucide-react";
import { weatherEmoji } from "@/lib/format";
import { getMap } from "@/lib/geo/mapRef";
import { useTransitStore } from "@/store/useTransitStore";
import ModeFilterPills from "./ModeFilterPills";
import PlaceSearch, { type PlaceItem } from "./PlaceSearch";

export default function TopFloatingBar() {
  const clock = useTransitStore((s) => s.clockLabel);
  const weather = useTransitStore((s) => s.weather);
  const count = useTransitStore((s) => s.activeCount);
  const reports = useTransitStore((s) => s.reports);
  const openStop = useTransitStore((s) => s.openStop);
  const openSheet = useTransitStore((s) => s.openSheet);
  const disrupted = reports.some((r) => r.report_type === "DISRUPTION" && Date.parse(r.expires_at) > Date.now());

  const pick = (p: PlaceItem) => {
    getMap()?.flyTo({
      center: [p.lng, p.lat],
      zoom: p.kind === "landmark" ? 16.8 : 16,
      pitch: p.kind === "landmark" ? 64 : 58,
      duration: 1400,
    });
    if (p.kind === "stop") openStop(p.id);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 p-3">
      <div className="relative flex flex-col gap-2 xl:block">
        <div className="pointer-events-auto flex max-w-[480px] items-center gap-2">
          <div className="glass hidden shrink-0 px-3 py-2.5 text-[13px] font-bold tracking-tight sm:block">
            Mini<span className="text-[#E11D48]">Jogja</span> 3D
          </div>
          <PlaceSearch className="min-w-0 flex-1" placeholder="Cari Stasiun Tugu, UGM, Malioboro, atau koridor..." onPick={pick} />
          <button
            onClick={() => openSheet("route")}
            className="glass flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[12px] font-semibold"
            aria-label="Rute A ke B"
          >
            <Route className="h-3.5 w-3.5 text-[#06B6D4]" />
            <span>Rute A → B</span>
          </button>
        </div>

        <div className="pointer-events-auto flex justify-start xl:absolute xl:left-1/2 xl:top-0 xl:-translate-x-1/2">
          <div className="glass flex max-w-full items-center gap-2 overflow-x-auto whitespace-nowrap px-3 py-1.5 text-[11.5px] no-scrollbar sm:gap-3 sm:px-4 sm:py-2 sm:text-[12px]">
            <span className="num font-medium">{clock} WIB</span>
            <span className="muted">·</span>
            <span>
              {weatherEmoji(weather?.code)} {weather?.ok && weather.temperature != null ? `${Math.round(weather.temperature)}°C` : "—"}
            </span>
            <span className="muted">·</span>
            <span>
              <span className="num">{count}</span> armada aktif · {disrupted ? "Ada gangguan" : "Lancar"}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto lg:hidden">
          <ModeFilterPills />
        </div>
      </div>
    </div>
  );
}
