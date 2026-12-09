"use client";

import { Cctv, Compass, LocateFixed, SunMoon } from "lucide-react";
import { getMap } from "@/lib/geo/mapRef";
import { useTransitStore } from "@/store/useTransitStore";

export default function MapActionButtons() {
  const is3D = useTransitStore((s) => s.is3D);
  const set3D = useTransitStore((s) => s.set3D);
  const theme = useTransitStore((s) => s.theme);
  const setTheme = useTransitStore((s) => s.setTheme);
  const setUserLocation = useTransitStore((s) => s.setUserLocation);
  const showToast = useTransitStore((s) => s.showToast);
  const showCctv = useTransitStore((s) => s.showCctv);
  const setShowCctv = useTransitStore((s) => s.setShowCctv);

  const locate = () => {
    if (!navigator.geolocation) return showToast("Browser kamu belum mendukung lokasi.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lng: pos.coords.longitude, lat: pos.coords.latitude };
        setUserLocation(p);
        getMap()?.flyTo({ center: [p.lng, p.lat], zoom: 15.5, duration: 1400 });
      },
      () => showToast("Lokasi belum diizinkan. Cek izin lokasi di browser ya."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const nextTheme = theme === "auto" ? "day" : theme === "day" ? "night" : "auto";
  const themeLabel = theme === "auto" ? "Auto" : theme === "day" ? "Siang" : "Malam";

  const btn = "glass flex h-10 w-10 items-center justify-center text-[12px] font-bold transition hover:scale-105 active:scale-95";
  return (
    <div className="pointer-events-auto fixed right-3 top-[148px] z-20 flex flex-col gap-2 lg:top-16">
      <button className={btn} onClick={() => set3D(!is3D)} aria-label="Ganti mode 3D atau 2D" title="Toggle 3D / 2D">
        {is3D ? "2D" : "3D"}
      </button>
      <button className={btn} onClick={locate} aria-label="Lokasi saya" title="Lokasi Saya">
        <LocateFixed className="h-4 w-4" />
      </button>
      <button
        className={btn}
        onClick={() => getMap()?.easeTo({ bearing: 0, duration: 700 })}
        aria-label="Reset arah ke utara"
        title="Reset Utara"
      >
        <Compass className="h-4 w-4" />
      </button>
      <button className={btn} onClick={() => setTheme(nextTheme)} aria-label={`Tema: ${themeLabel}`} title={`Tema: ${themeLabel}`}>
        <SunMoon className="h-4 w-4" />
      </button>
      <button
        className={btn}
        onClick={() => setShowCctv(!showCctv)}
        aria-pressed={showCctv}
        aria-label={showCctv ? "Sembunyikan titik CCTV" : "Tampilkan titik CCTV"}
        title="Titik CCTV"
        style={showCctv ? { background: "#C2410C", color: "#fff", borderColor: "#C2410C" } : undefined}
      >
        <Cctv className="h-4 w-4" />
      </button>
    </div>
  );
}
