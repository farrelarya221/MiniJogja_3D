"use client";

import dynamic from "next/dynamic";
import AppBootstrap from "@/components/AppBootstrap";
import HudRoot from "@/components/HudRoot";

// maplibre-gl menyentuh `window` saat import, jadi hanya dimuat di klien.
const TransitMap3D = dynamic(() => import("@/components/map/TransitMap3D"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center text-[14px] muted">Lagi nyiapin peta 3D Jogja…</div>
  ),
});

export default function Home() {
  return (
    <main className="fixed inset-0">
      <h1 className="sr-only">MiniJogja 3D — Peta Transit 3D Realtime Yogyakarta</h1>
      <TransitMap3D />
      <HudRoot />
      <AppBootstrap />
    </main>
  );
}
