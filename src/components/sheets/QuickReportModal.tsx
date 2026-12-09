"use client";

import { useState } from "react";
import { realtime } from "@/lib/supabase/client";
import { startSharing, stopSharing } from "@/lib/transit/gpsShare";
import { ROUTES, routesAtStop, STOPS } from "@/lib/transit/network";
import { useTransitStore } from "@/store/useTransitStore";
import type { LiveReport, ReportType } from "@/types/transit";
import SheetShell from "./SheetShell";

const LS_LAST = "minijogja:lastReportAt";

const ACTIONS: { label: string; type: ReportType; crowd: number; delay: number; color: string }[] = [
  { label: "Lengang", type: "NORMAL", crowd: 1, delay: 0, color: "#22C55E" },
  { label: "Ramai", type: "CROWDED", crowd: 2, delay: 0, color: "#FACC15" },
  { label: "Padat", type: "CROWDED", crowd: 3, delay: 0, color: "#EF4444" },
  { label: "Terlambat +5", type: "DELAY", crowd: 1, delay: 5, color: "#FACC15" },
  { label: "Terlambat +10", type: "DELAY", crowd: 1, delay: 10, color: "#F59E0B" },
  { label: "Terlambat +15", type: "DELAY", crowd: 1, delay: 15, color: "#EF4444" },
  { label: "Baru Lewat", type: "PASSED", crowd: 1, delay: 0, color: "#0284C7" },
  { label: "Gangguan/Hujan", type: "DISRUPTION", crowd: 3, delay: 0, color: "#EF4444" },
];

export default function QuickReportModal() {
  const selected = useTransitStore((s) => s.selectedStopId);
  const user = useTransitStore((s) => s.userLocation);
  const sharing = useTransitStore((s) => s.sharingGps);
  const upsert = useTransitStore((s) => s.upsertReport);
  const flashStop = useTransitStore((s) => s.flashStop);
  const showToast = useTransitStore((s) => s.showToast);
  const closeSheet = useTransitStore((s) => s.closeSheet);

  const nearest = user
    ? STOPS.reduce((b, s) => (Math.hypot(s.lng - user.lng, s.lat - user.lat) < Math.hypot(b.lng - user.lng, b.lat - user.lat) ? s : b))
    : null;
  const [stopId, setStopId] = useState(selected ?? nearest?.id ?? "st-tugu");
  const [routeId, setRouteId] = useState<string>("");
  const [gpsRoute, setGpsRoute] = useState(ROUTES[0].id);
  const [busy, setBusy] = useState(false);

  const routes = routesAtStop(stopId);

  const send = async (a: (typeof ACTIONS)[number]) => {
    const last = Number(localStorage.getItem(LS_LAST) ?? 0);
    if (Date.now() - last < 60_000) {
      showToast("Sabar ya, 1 laporan per menit biar nggak ramai spam.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stop_id: stopId,
          route_id: routeId || routes[0]?.id || null,
          report_type: a.type,
          crowd_level: a.crowd,
          delay_minutes: a.delay,
        }),
      });
      if (res.status === 429) {
        showToast("Sabar ya, 1 laporan per menit biar nggak ramai spam.");
        return;
      }
      if (!res.ok) throw new Error("gagal");
      const report = (await res.json()) as LiveReport;
      localStorage.setItem(LS_LAST, String(Date.now()));
      upsert(report);
      realtime.publishReport(report);
      flashStop(stopId);
      showToast("Makasih! Info kamu udah tampil di peta");
      closeSheet();
    } catch {
      showToast("Laporan belum terkirim. Coba lagi ya.");
    } finally {
      setBusy(false);
    }
  };

  const toggleGps = () => {
    if (sharing) return stopSharing();
    if (!startSharing(gpsRoute)) showToast("Browser kamu belum mendukung lokasi.");
    else showToast("Radar LIVE nyala. Lokasimu anonim & berhenti saat tab ditutup.");
  };

  return (
    <SheetShell title="Lapor Kondisi">
      <label className="muted block pb-1 text-[11px] font-medium uppercase tracking-wider">Lokasi</label>
      <select
        value={stopId}
        onChange={(e) => {
          setStopId(e.target.value);
          setRouteId("");
        }}
        className="glass mb-2 w-full px-3 py-2 text-[13px] outline-none"
        aria-label="Pilih stasiun atau halte"
      >
        {STOPS.map((s) => (
          <option key={s.id} value={s.id} className="text-black">
            {s.name}
          </option>
        ))}
      </select>
      <select
        value={routeId}
        onChange={(e) => setRouteId(e.target.value)}
        className="glass mb-3 w-full px-3 py-2 text-[13px] outline-none"
        aria-label="Pilih rute"
      >
        <option value="" className="text-black">
          Rute: otomatis
        </option>
        {routes.map((r) => (
          <option key={r.id} value={r.id} className="text-black">
            {r.code}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map((a) => (
          <button
            key={a.label}
            disabled={busy}
            onClick={() => send(a)}
            className="glass flex items-center gap-2 px-3 py-3 text-left text-[13px] font-medium disabled:opacity-50"
          >
            <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: a.color }} />
            {a.label}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-xl bg-white/5 p-3">
        <p className="pb-2 text-[13px] font-semibold">Lagi di KRL/Trans? Bantu hidupkan radar LIVE</p>
        {!sharing && (
          <select
            value={gpsRoute}
            onChange={(e) => setGpsRoute(e.target.value)}
            className="glass mb-2 w-full px-3 py-2 text-[13px] outline-none"
            aria-label="Pilih rute yang sedang dinaiki"
          >
            {ROUTES.map((r) => (
              <option key={r.id} value={r.id} className="text-black">
                {r.code} · {r.name}
              </option>
            ))}
          </select>
        )}
        <button
          onClick={toggleGps}
          className={`pill w-full py-2.5 text-[13px] font-semibold ${sharing ? "bg-[#B91C1C] text-white" : "bg-[#0E7490] text-white"}`}
        >
          {sharing ? "Berhenti bagikan GPS" : "Bagikan GPS (anonim)"}
        </button>
      </div>
    </SheetShell>
  );
}
