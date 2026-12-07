"use client";

import { useEffect, useState } from "react";
import { rupiah } from "@/lib/format";
import { getMap } from "@/lib/geo/mapRef";
import { useTransitStore } from "@/store/useTransitStore";
import type { RouteOption } from "@/types/transit";
import PlaceSearch, { type PlaceItem } from "@/components/hud/PlaceSearch";
import SheetShell from "./SheetShell";

interface Point {
  name: string;
  lng: number;
  lat: number;
}

export default function RoutePlannerSheet() {
  const userLocation = useTransitStore((s) => s.userLocation);
  const setUserLocation = useTransitStore((s) => s.setUserLocation);
  const routeResult = useTransitStore((s) => s.routeResult);
  const setRouteResult = useTransitStore((s) => s.setRouteResult);
  const closeSheet = useTransitStore((s) => s.closeSheet);
  const showToast = useTransitStore((s) => s.showToast);
  const [from, setFrom] = useState<Point | null>(null);
  const [to, setTo] = useState<Point | null>(null);
  const [options, setOptions] = useState<{ fastest: RouteOption | null; cheapest: RouteOption | null } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => () => setRouteResult(null), [setRouteResult]);

  const useMyLocation = () => {
    if (userLocation) return setFrom({ name: "Lokasi Saya", ...userLocation });
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        const pt = { lng: p.coords.longitude, lat: p.coords.latitude };
        setUserLocation(pt);
        setFrom({ name: "Lokasi Saya", ...pt });
      },
      () => showToast("Lokasi belum diizinkan. Pilih titik asal dari pencarian ya."),
    );
  };

  const search = async () => {
    if (!from || !to) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/routing?from=${from.lng},${from.lat}&to=${to.lng},${to.lat}`);
      const data = (await res.json()) as { fastest: RouteOption | null; cheapest: RouteOption | null };
      setOptions(data);
      setRouteResult(data.fastest);
    } catch {
      showToast("Gagal cari rute. Coba lagi sebentar ya.");
    } finally {
      setLoading(false);
    }
  };

  const pickPlace = (set: (p: Point) => void) => (p: PlaceItem) => {
    set({ name: p.name, lng: p.lng, lat: p.lat });
    getMap()?.flyTo({ center: [p.lng, p.lat], zoom: 14, duration: 900 });
  };

  const card = (o: RouteOption | null, label: string) =>
    o && (
      <button
        key={o.kind}
        onClick={() => setRouteResult(o)}
        aria-pressed={routeResult?.kind === o.kind}
        className={`glass flex-1 p-3 text-left ${routeResult?.kind === o.kind ? "!border-[#06B6D4]" : ""}`}
      >
        <div className="muted text-[11px] font-medium uppercase tracking-wider">{label}</div>
        <div className="num text-[22px] font-bold leading-tight">{o.totalMinutes} mnt</div>
        <div className="muted text-[12px]">
          {o.transfers} transit · {rupiah(o.totalFare)}
        </div>
      </button>
    );

  return (
    <SheetShell title="Rute A → B">
      <div className="flex flex-col gap-2 pb-3">
        <div className="flex gap-2">
          <PlaceSearch className="flex-1" placeholder="Dari mana?" value={from?.name} onPick={pickPlace(setFrom)} />
          <button className="pill glass" onClick={useMyLocation} aria-label="Pakai lokasi saya">
            ◎
          </button>
        </div>
        <PlaceSearch placeholder="Mau ke mana?" value={to?.name} onPick={pickPlace(setTo)} />
        <button
          onClick={search}
          disabled={!from || !to || loading}
          className="pill bg-[#06B6D4] py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Lagi nyari rute…" : "Cari rute"}
        </button>
      </div>

      {options && !options.fastest && (
        <p className="muted text-[13px]">Belum ketemu rute transit yang nyambung. Coba titik lain yang lebih dekat halte/stasiun.</p>
      )}
      {options?.fastest && (
        <>
          <div className="flex gap-2 pb-3">
            {card(options.fastest, "Tercepat")}
            {card(options.cheapest, "Termurah")}
          </div>
          {routeResult && (
            <ol className="flex flex-col gap-2">
              {routeResult.legs.map((l, i) => (
                <li key={i} className="flex items-start gap-3 rounded-xl bg-white/5 px-3 py-2 text-[13px]">
                  <span
                    className="pill shrink-0 text-white"
                    style={{ background: l.type === "WALK" ? "#475569" : (l.color ?? "#475569") }}
                  >
                    {l.type === "WALK" ? "Jalan" : l.routeCode}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate">
                      {l.fromName} → {l.toName}
                    </div>
                    <div className="muted num text-[12px]">
                      {l.minutes} mnt{l.fare ? ` · ${rupiah(l.fare)}` : ""}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      <button className="pill glass mt-3" onClick={closeSheet}>
        Selesai
      </button>
    </SheetShell>
  );
}
