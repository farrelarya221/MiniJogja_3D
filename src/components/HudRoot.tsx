"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Megaphone, Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { useTransitStore } from "@/store/useTransitStore";
import MapActionButtons from "@/components/hud/MapActionButtons";
import ModeFilterPills from "@/components/hud/ModeFilterPills";
import TimeControlDock from "@/components/hud/TimeControlDock";
import TopFloatingBar from "@/components/hud/TopFloatingBar";
import QuickReportModal from "@/components/sheets/QuickReportModal";
import RoutePlannerSheet from "@/components/sheets/RoutePlannerSheet";
import StopBoardSheet from "@/components/sheets/StopBoardSheet";
import VehicleDetailCard from "@/components/sheets/VehicleDetailCard";
import CctvSheet from "@/components/sheets/CctvSheet";

const spring = { type: "spring", stiffness: 320, damping: 28 } as const;

function Toast() {
  const toast = useTransitStore((s) => s.toast);
  const showToast = useTransitStore((s) => s.showToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => showToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast, showToast]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[116px] z-40 flex justify-center px-4 lg:top-16">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={spring}
            role="status"
            className="glass px-4 py-2 text-[13px] font-medium"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Ringkasan halte terdekat (mobile, posisi peek bottom sheet). */
function NearbyPeek() {
  const user = useTransitStore((s) => s.userLocation);
  const openStop = useTransitStore((s) => s.openStop);
  const openSheet = useTransitStore((s) => s.openSheet);
  const [near, setNear] = useState<{ id: string; name: string; distance_m: number } | null>(null);

  useEffect(() => {
    const p = user ?? { lng: 110.3633, lat: -7.7893 };
    fetch(`/api/nearby?lat=${p.lat}&lng=${p.lng}&radius=1000`)
      .then((r) => r.json())
      .then((d: { stops: { id: string; name: string; distance_m: number }[] }) => setNear(d.stops[0] ?? null))
      .catch(() => setNear(null));
  }, [user]);

  return (
    <div
      className="glass pointer-events-auto fixed inset-x-0 bottom-0 z-20 flex items-center gap-2 !rounded-b-none px-3.5 pt-2 lg:hidden"
      style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
    >
      <div className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30" />
      <button
        className="min-w-0 flex-1 truncate pt-2 text-left text-[12.5px]"
        onClick={() => near && openStop(near.id)}
        disabled={!near}
      >
        <span className="muted">{user ? "Terdekat: " : "Populer: "}</span>
        <strong>{near ? `${near.name} (${Math.round(near.distance_m)}m)` : "Stasiun Tugu"}</strong>
      </button>
      <button
        className="pill glass mt-2 flex shrink-0 items-center gap-1 !px-2.5"
        onClick={() => openSheet("report")}
        aria-label="Bagikan GPS"
      >
        <Radio className="h-3.5 w-3.5 text-[#06B6D4]" />
        <span>GPS</span>
      </button>
      <button className="pill mt-2 shrink-0 bg-[#06B6D4] font-semibold text-white" onClick={() => openSheet("report")}>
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
        <button className="pill glass flex items-center gap-1.5 py-2.5" onClick={() => openSheet("report")}>
          <Radio className="h-3.5 w-3.5 text-[#06B6D4]" />
          <span>Bagikan GPS</span>
        </button>
        <button className="pill flex items-center gap-1.5 bg-[#06B6D4] py-2.5 font-semibold text-white shadow-lg" onClick={() => openSheet("report")}>
          <Megaphone className="h-3.5 w-3.5" />
          <span>Lapor Kondisi</span>
        </button>
      </div>

      <NearbyPeek />
      <AnimatePresence mode="wait">
        {sheet === "stop" && <StopBoardSheet key="stop" />}
        {sheet === "vehicle" && <VehicleDetailCard key="vehicle" />}
        {sheet === "route" && <RoutePlannerSheet key="route" />}
        {sheet === "report" && <QuickReportModal key="report" />}
        {sheet === "cctv" && <CctvSheet key="cctv" />}
      </AnimatePresence>
      <Toast />
    </>
  );
}
