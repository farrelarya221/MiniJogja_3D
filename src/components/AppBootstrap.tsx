"use client";

import { useEffect } from "react";
import { getSimSeconds } from "@/lib/time/timeEngine";
import { fmtClock } from "@/lib/transit/network";
import { solarLook } from "@/lib/time/solar";
import { realtime } from "@/lib/supabase/client";
import { useTransitStore } from "@/store/useTransitStore";
import type { Weather } from "@/types/transit";

/** Efek global frekuensi rendah: jam 1 Hz, cuaca 15 mnt, realtime, pembersihan 30 dtk, service worker. */
export default function AppBootstrap() {
  useEffect(() => {
    const st = useTransitStore.getState;

    const tick = () => {
      const sec = getSimSeconds();
      st().setClock(fmtClock(sec), solarLook(sec, st().theme).isDay);
    };
    tick();
    const clock = setInterval(tick, 1000);

    const loadWeather = async () => {
      try {
        const w = (await (await fetch("/api/weather")).json()) as Weather;
        st().setWeather(w);
      } catch {
        /* offline: biarkan */
      }
    };
    void loadWeather();
    const weather = setInterval(loadWeather, 15 * 60_000);

    void realtime.fetchActiveReports().then((r) => st().setReports(r));
    const unsub = realtime.subscribe(
      (r) => st().upsertReport(r),
      (p) => st().upsertPing(p),
    );
    const cleanup = setInterval(() => st().cleanup(), 30_000);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    return () => {
      clearInterval(clock);
      clearInterval(weather);
      clearInterval(cleanup);
      unsub();
    };
  }, []);

  return null;
}
