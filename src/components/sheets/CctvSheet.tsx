"use client";

import { useEffect, useState } from "react";
import { Cctv, ExternalLink, LayoutGrid, X } from "lucide-react";
import { CCTV_BY_ID, CCTV_POINTS, CCTV_PORTAL_DIY, CCTV_PORTAL_PEMKOT } from "@/data/seed/cctv";
import { getMap } from "@/lib/geo/mapRef";
import { useTransitStore } from "@/store/useTransitStore";
import SheetShell from "./SheetShell";

const WALL_IDS = ["cctv-stasiun-tugu", "cctv-malioboro", "cctv-tugu", "cctv-teteg"];

// Cache ID live terbaru dari /api/cctv di memori klien agar tidak fetch berulang
let liveVideoMapCache: Record<string, string> | null = null;

export default function CctvSheet() {
  const id = useTransitStore((s) => s.selectedCctvId);
  const openCctv = useTransitStore((s) => s.openCctv);
  const [wallOpen, setWallOpen] = useState(false);
  const [liveMap, setLiveMap] = useState<Record<string, string> | null>(liveVideoMapCache);

  useEffect(() => {
    if (liveVideoMapCache) return;
    let alive = true;
    fetch("/api/cctv")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { videos?: Record<string, string> } | null) => {
        if (!d?.videos) return;
        liveVideoMapCache = d.videos;
        if (alive) setLiveMap(d.videos);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const cctv = id ? CCTV_BY_ID.get(id) : undefined;
  if (!cctv) return null;

  const videoIdOf = (camId: string) => liveMap?.[camId] ?? CCTV_BY_ID.get(camId)?.youtubeVideoId ?? "";
  const activeVideoId = videoIdOf(cctv.id);

  const switchCam = (camId: string) => {
    const next = CCTV_BY_ID.get(camId);
    if (!next) return;
    openCctv(next.id);
    getMap()?.flyTo({ center: [next.lng, next.lat], zoom: 16.5, duration: 900 });
  };

  return (
    <>
      <SheetShell title={`CCTV · ${cctv.shortName}`}>
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <p className="muted flex min-w-0 items-center gap-1.5 truncate text-[12.5px]">
            <Cctv className="h-3.5 w-3.5 shrink-0 text-[#B91C1C]" />
            <span className="truncate">{cctv.area}</span>
          </p>
          <button
            type="button"
            onClick={() => setWallOpen(true)}
            className="pill glass flex shrink-0 items-center gap-1 !px-2.5 !py-1 text-[11px] font-semibold"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#0E7490]" />
            <span>CCTV Wall</span>
          </button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
          <iframe
            key={activeVideoId}
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=1&mute=1&playsinline=1&rel=0`}
            title={`Live CCTV ${cctv.name}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <span className="pill livepulse pointer-events-none absolute left-2 top-2 bg-[#B91C1C] !px-2 !py-0.5 text-[10px] font-bold text-white">
            ● LIVE
          </span>
        </div>

        <div className="pt-3">
          <p className="muted pb-1.5 text-[11px] font-medium uppercase tracking-wider">
            Pindah Kamera LIVE ({CCTV_POINTS.length} Titik)
          </p>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {CCTV_POINTS.map((cam) => {
              const active = cam.id === cctv.id;
              return (
                <button
                  type="button"
                  key={cam.id}
                  onClick={() => switchCam(cam.id)}
                  className={`pill shrink-0 !text-[11px] ${active ? "bg-[#B91C1C] text-white" : "glass"}`}
                >
                  ● {cam.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-3">
          <a
            href={CCTV_PORTAL_PEMKOT}
            target="_blank"
            rel="noopener noreferrer"
            className="pill glass flex items-center justify-center gap-1.5 py-2 text-[11.5px] font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">100+ CCTV Pemkot</span>
          </a>
          <a
            href={CCTV_PORTAL_DIY}
            target="_blank"
            rel="noopener noreferrer"
            className="pill glass flex items-center justify-center gap-1.5 py-2 text-[11.5px] font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">CCTV DIY (MAM)</span>
          </a>
        </div>

        <p className="muted pt-2.5 text-[11px]">
          Sumber siaran langsung resmi: {cctv.provider}.
        </p>
      </SheetShell>

      {wallOpen && (
        <div
          role="dialog"
          aria-label="CCTV Wall Live Yogyakarta"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setWallOpen(false)}
        >
          <div
            className="glass flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden p-3 sm:p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2">
                <span className="pill livepulse bg-[#B91C1C] !px-2 !py-0.5 text-[10px] font-bold text-white">● LIVE</span>
                <h2 className="text-[15px] font-semibold sm:text-[17px]">CCTV Wall · Stasiun Tugu – Malioboro – Tugu</h2>
              </div>
              <button
                type="button"
                onClick={() => setWallOpen(false)}
                aria-label="Tutup CCTV Wall"
                className="pill glass flex items-center justify-center !p-2"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="no-scrollbar grid grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2">
              {WALL_IDS.map((wid) => {
                const cam = CCTV_BY_ID.get(wid)!;
                const vid = videoIdOf(cam.id);
                return (
                  <div key={cam.id} className="overflow-hidden rounded-xl bg-black/80">
                    <div className="relative aspect-video w-full">
                      <iframe
                        className="absolute inset-0 h-full w-full"
                        src={`https://www.youtube.com/embed/${vid}?autoplay=1&mute=1&playsinline=1&rel=0`}
                        title={`Live CCTV ${cam.name}`}
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                    </div>
                    <div className="flex items-center justify-between px-3 py-1.5 text-[12px]">
                      <span className="font-medium text-white">{cam.shortName}</span>
                      <button
                        type="button"
                        className="text-[11px] text-[#38bdf8] hover:underline"
                        onClick={() => {
                          setWallOpen(false);
                          switchCam(cam.id);
                        }}
                      >
                        Fokus peta →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
