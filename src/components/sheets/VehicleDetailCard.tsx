"use client";

import { useEffect, useState } from "react";
import { countdown } from "@/lib/format";
import { NET_BY_ID, STOP_BY_ID } from "@/lib/transit/network";
import { vehicleRegistry } from "@/lib/transit/vehicleRegistry";
import { useTransitStore } from "@/store/useTransitStore";
import type { CameraMode } from "@/types/transit";
import SheetShell from "./SheetShell";

const CAMS: { key: CameraMode; label: string }[] = [
  { key: "follow", label: "Follow" },
  { key: "heli", label: "Helikopter" },
  { key: "cab", label: "Cab View" },
];

export default function VehicleDetailCard() {
  const id = useTransitStore((s) => s.selectedVehicleId);
  const camera = useTransitStore((s) => s.cameraMode);
  const setCamera = useTransitStore((s) => s.setCameraMode);
  const close = useTransitStore((s) => s.closeSheet);
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const v = id ? vehicleRegistry.get(id) : undefined;
  const net = v ? NET_BY_ID.get(v.routeId) : undefined;

  if (!v || !net) {
    return (
      <SheetShell title="Armada">
        <p className="muted text-[13px]">Armada ini sudah selesai beroperasi.</p>
        <button className="pill glass mt-3" onClick={close}>
          Tutup
        </button>
      </SheetShell>
    );
  }

  const ids = net.route.stopIds;
  const destId = v.direction === "OUTBOUND" ? ids[ids.length - 1] : ids[0];
  const live = v.source === "LIVE_GPS";

  return (
    <SheetShell title={`${net.route.code} · ${v.tripCode.split("-").slice(-2).join("-")}`}>
      <p className="muted pb-2 text-[13px]">{net.route.name}</p>
      <span
        className="pill inline-block text-white"
        style={{ background: live ? "#06B6D4" : "#475569" }}
      >
        {live ? "LIVE GPS · dari penumpang di dalam" : "Estimasi Jadwal · sinkron otomatis"}
      </span>
      <dl className="grid grid-cols-2 gap-2 pt-3 text-[13px]">
        <div className="rounded-xl bg-white/5 p-3">
          <dt className="muted text-[11px]">Tujuan akhir</dt>
          <dd className="font-semibold">{STOP_BY_ID.get(destId)?.name}</dd>
        </div>
        <div className="rounded-xl bg-white/5 p-3">
          <dt className="muted text-[11px]">{v.dwelling ? "Sedang berhenti di" : "Berikutnya"}</dt>
          <dd className="font-semibold">{STOP_BY_ID.get(v.nextStopId)?.name}</dd>
        </div>
        <div className="col-span-2 rounded-xl bg-white/5 p-3">
          <dt className="muted text-[11px]">ETA</dt>
          <dd className="num text-[24px] font-bold">{countdown(v.etaSec)}</dd>
        </div>
      </dl>
      <h3 className="muted pb-1 pt-4 text-[11px] font-medium uppercase tracking-wider">Mode kamera</h3>
      <div className="flex gap-2">
        {CAMS.map((c) => (
          <button
            key={c.key}
            onClick={() => setCamera(camera === c.key ? "none" : c.key)}
            aria-pressed={camera === c.key}
            className={`pill flex-1 ${camera === c.key ? "bg-[#06B6D4] text-white" : "glass"}`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </SheetShell>
  );
}
