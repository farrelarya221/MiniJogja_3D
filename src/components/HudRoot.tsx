"use client";

import dynamic from "next/dynamic";
import { Megaphone, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { useTransitStore } from "@/store/useTransitStore";
import MapActionButtons from "@/components/hud/MapActionButtons";
import ModeFilterPills from "@/components/hud/ModeFilterPills";
import TimeControlDock from "@/components/hud/TimeControlDock";
import TopFloatingBar from "@/components/hud/TopFloatingBar";

// Lazy-load seluruh panel/sheet (termasuk framer-motion) hanya saat pengguna membukanya
const StopBoardSheet = dynamic(() => import("@/components/sheets/StopBoardSheet"), { ssr: false });
const VehicleDetailCard = dynamic(() => import("@/components/sheets/VehicleDetailCard"), { ssr: false });
const RoutePlannerSheet = dynamic(() => import("@/components/sheets/RoutePlannerSheet"), { ssr: false });
const QuickReportModal = dynamic(() => import("@/components/sheets/QuickReportModal"), { ssr: false });
const CctvSheet = dynamic(() => import("@/components/sheets/CctvSheet"), { ssr: false });

function Toast() {
  const toast = useTransitStore((s) => s.toast);
  const showToast = useTransitStore((s) => s.showToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => showToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast, showToast]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[116px] z-40 flex justify-center px-4 lg:top-16">
      <div role="status" className="glass px-4 py-2 text-[13px] font-medium shadow-lg">
        {toast}
      </div>
    </div>
  );
}

/** Ringkasan halte terdekat (khusus mobile, fetch ditunda agar tidak menghambat LCP). */
function NearbyPeek() {
  const user = useTransitStore((s) => s.userLocation);
  const openStop = useTransitStore((s) => s.openStop);
  const openSheet = useTransitStore((s) => s.openSheet);
  const [near, setNear] = useState<{ id: string; name: string; distance_m: number } | null>(null);

  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    const p = user ?? { lng: 110.3635, lat: -7.7892 };
    const timer = setTimeout(() => {
      fetch(`/api/nearby?lat=${p.lat}&lng=${p.lng}&radius=1000`)
        .then((r) => r.json())
        .then((d: { stops: { id: string; name: string; distance_m: number }[] }) => setNear(d.stops[0] ?? null))
        .catch(() => setNear(null));
    }, 600);
    return () => clearTimeout(timer);
  }, [user]);

  return (
    <div
      className="glass pointer-events-auto fixed inset-x-0 bottom-0 z-20 flex items-center gap-2 !rounded-b-none px-3.5 pt-2 lg:hidden"
      style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
    >
      <div className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-current opacity-25" />
      <button
        type="button"
        className="min-w-0 flex-1 truncate pt-2 text-left text-[12.5px]"
        onClick={() => near && openStop(near.id)}
        disabled={!near}
      >
        <span className="muted">{user ? "Terdekat: " : "Populer: "}</span>
        <strong>{near ? `${near.name} (${Math.round(near.distance_m)}m)` : "Stasiun Tugu"}</strong>
      </button>
      <button
        type="button"
        className="pill glass mt-2 flex shrink-0 items-center gap-1 !px-2.5"
        onClick={() => openSheet("report")}
        aria-label="Bagikan GPS"
      >
        <Radio className="h-3.5 w-3.5 text-[#0E7490]" />
        <span>GPS</span>
      </button>
      <button
        type="button"
        className="pill mt-2 shrink-0 bg-[#0E7490] font-semibold text-white"
        onClick={() => openSheet("report")}
      >
        Lapor
      </button>
    </div>
  );
}

export default function HudRoot() {
  const sheet = useTransitStore((s) => s.sheet);
  const openSheet = useTransitStore((s) => s.openSheet);

  return (
    <>
      <TopFloatingBar />
      <div className="pointer-events-auto fixed right-3 top-3 z-20 hidden lg:block">
        <ModeFilterPills />
      </div>
      <MapActionButtons />
      <TimeControlDock />

      <div className="pointer-events-auto fixed bottom-4 right-3 z-20 hidden flex-col items-end gap-2 lg:flex">
        <button type="button" className="pill glass flex items-center gap-1.5 py-2.5" onClick={() => openSheet("report")}>
          <Radio className="h-3.5 w-3.5 text-[#0E7490]" />
          <span>Bagikan GPS</span>
        </button>
        <button
          type="button"
          className="pill flex items-center gap-1.5 bg-[#0E7490] py-2.5 font-semibold text-white shadow-lg"
          onClick={() => openSheet("report")}
        >
          <Megaphone className="h-3.5 w-3.5" />
          <span>Lapor Kondisi</span>
        </button>
      </div>

      <NearbyPeek />
      {sheet === "stop" && <StopBoardSheet />}
      {sheet === "vehicle" && <VehicleDetailCard />}
      {sheet === "route" && <RoutePlannerSheet />}
      {sheet === "report" && <QuickReportModal />}
      {sheet === "cctv" && <CctvSheet />}
      <Toast />
    </>
  );
}
