"use client";

import { useEffect, useMemo, useState } from "react";
import { Cctv } from "lucide-react";
import { nearestCctv } from "@/data/seed/cctv";
import { countdown, timeAgo } from "@/lib/format";
import { getSimSeconds } from "@/lib/time/timeEngine";
import { nextDepartures } from "@/lib/transit/interpolator";
import { routesAtStop, STOP_BY_ID } from "@/lib/transit/network";
import { realtime } from "@/lib/supabase/client";
import { delayByRoute, stopStatus, useTransitStore } from "@/store/useTransitStore";
import type { LiveReport } from "@/types/transit";
import SheetShell from "./SheetShell";

const TYPE_LABEL: Record<string, string> = {
  NORMAL: "Lengang",
  CROWDED: "Ramai",
  DELAY: "Terlambat",
  PASSED: "Baru lewat",
  DISRUPTION: "Gangguan/Hujan",
};

export default function StopBoardSheet() {
  const stopId = useTransitStore((s) => s.selectedStopId);
  const reports = useTransitStore((s) => s.reports);
  const upsert = useTransitStore((s) => s.upsertReport);
  const openSheet = useTransitStore((s) => s.openSheet);
  const openCctv = useTransitStore((s) => s.openCctv);
  const [, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const stop = stopId ? STOP_BY_ID.get(stopId) : undefined;
  const delays = useMemo(() => delayByRoute(reports), [reports]);
  if (!stop) return null;

  const simSec = getSimSeconds();
  const deps = nextDepartures(stop.id, simSec, delays, 6);
  const status = stopStatus(reports, stop.id);
  const noun = stop.type === "STATION" ? "Stasiun" : "Halte";
  const msg =
    status === "ok"
      ? `${noun} lagi lengang, aman buat santai.`
      : status === "busy"
        ? "Lumayan ramai—tetap waspada ya."
        : "Lumayan padat nih—siap-siap antre ya.";
  const dot = status === "ok" ? "#22C55E" : status === "busy" ? "#FACC15" : "#EF4444";
  const nearCam = nearestCctv(stop.lng, stop.lat, 600);

  const feed = reports
    .filter((r) => r.stop_id === stop.id && Date.now() - Date.parse(r.created_at) < 30 * 60_000)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  const act = async (r: LiveReport, action: "upvote" | "resolve") => {
    const next: LiveReport =
      action === "upvote"
        ? { ...r, upvotes: r.upvotes + 1 }
        : { ...r, expires_at: new Date(Date.now() - 1000).toISOString() };
    upsert(next);
    realtime.publishReport(next);
    void fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, action }),
    });
  };

  return (
    <SheetShell title={stop.name}>
      <div className="flex flex-wrap gap-1.5 pb-2">
        {routesAtStop(stop.id).map((r) => (
          <span key={r.id} className="pill text-white" style={{ background: r.color }}>
            {r.code}
          </span>
        ))}
      </div>
      <p className="flex items-center gap-2 pb-3 text-[13px]">
        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: dot }} />
        {msg}
      </p>
      {nearCam && (
        <button
          onClick={() => openCctv(nearCam.cctv.id)}
          className="mb-3 flex w-full items-center gap-2 rounded-xl bg-[#F97316]/15 px-3 py-2 text-left text-[13px]"
        >
          <Cctv className="h-4 w-4 shrink-0 text-[#F97316]" />
          <span className="min-w-0 flex-1 truncate">
            Lihat CCTV terdekat: <strong>{nearCam.cctv.name}</strong>
          </span>
          <span className="muted num shrink-0 text-[11px]">{nearCam.distanceM}m</span>
        </button>
      )}

      <h3 className="muted pb-1 text-[11px] font-medium uppercase tracking-wider">Keberangkatan berikutnya</h3>
      <ul className="flex flex-col gap-1.5 pb-3">
        {deps.length === 0 && <li className="muted text-[13px]">Belum ada jadwal lagi hari ini.</li>}
        {deps.map((d) => (
          <li key={d.tripCode} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
            <span className="pill text-white" style={{ background: d.color }}>
              {d.routeCode}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px]">ke {d.destination}</span>
            <span className="num text-[22px] font-bold leading-none">{countdown(d.arriveSimSec - simSec)}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between pb-1">
        <h3 className="muted text-[11px] font-medium uppercase tracking-wider">Laporan penumpang · 30 menit</h3>
        <button onClick={() => openSheet("report")} className="pill bg-[#06B6D4] text-white">
          Lapor
        </button>
      </div>
      {feed.length === 0 ? (
        <p className="muted text-[13px]">Belum ada laporan 25 menit terakhir. Kalau lagi di sini, kabari yang lain yuk!</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {feed.map((r) => (
            <li key={r.id} className="rounded-xl bg-white/5 px-3 py-2 text-[13px]">
              <div className="flex items-center justify-between">
                <strong>
                  {TYPE_LABEL[r.report_type]}
                  {r.report_type === "DELAY" ? ` +${r.delay_minutes}m` : ""}
                </strong>
                <span className="muted text-[11px]">{timeAgo(r.created_at)}</span>
              </div>
              {r.note && <p className="muted">{r.note}</p>}
              <div className="mt-1.5 flex gap-2">
                <button className="pill glass" onClick={() => act(r, "upvote")}>
                  Masih Terjadi · {r.upvotes}
                </button>
                <button className="pill glass" onClick={() => act(r, "resolve")}>
                  Sudah Lancar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SheetShell>
  );
}
