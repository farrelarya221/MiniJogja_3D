"use client";

import { AnimatePresence, motion } from "framer-motion";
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
    <div className="glass pointer-events-auto fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 !rounded-b-none px-4 pb-4 pt-2 lg:hidden">
      <div className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30" />
      <button
        className="min-w-0 flex-1 pt-2 text-left text-[13px]"
        onClick={() => near && openStop(near.id)}
        disabled={!near}
      >
        <span className="muted">{user ? "Terdekat: " : "Stasiun/Halte populer: "}</span>
        <strong>{near ? `${near.name} (${Math.round(near.distance_m)}m)` : "Stasiun Yogyakarta (Tugu)"}</strong>
      </button>
      <button className="pill mt-2 bg-[#06B6D4] text-white" onClick={() => openSheet("report")}>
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

      <div className="pointer-events-auto fixed bottom-[150px] right-3 z-20 flex flex-col items-end gap-2 lg:bottom-4">
        <button className="pill glass py-2.5" onClick={() => openSheet("report")}>
          📡 Bagikan GPS
        </button>
        <button className="pill bg-[#06B6D4] py-2.5 font-semibold text-white shadow-lg" onClick={() => openSheet("report")}>
          ✋ Lapor Kondisi
        </button>
      </div>

      <NearbyPeek />
      <AnimatePresence mode="wait">
        {sheet === "stop" && <StopBoardSheet key="stop" />}
        {sheet === "vehicle" && <VehicleDetailCard key="vehicle" />}
        {sheet === "route" && <RoutePlannerSheet key="route" />}
        {sheet === "report" && <QuickReportModal key="report" />}
      </AnimatePresence>
      <Toast />
    </>
  );
}
