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
      if (document.hidden) return;
      const sec = getSimSeconds();
      st().setClock(fmtClock(sec), solarLook(sec, st().theme).isDay);
    };
    tick();
    const clock = setInterval(tick, 1000);

    let unsub = () => {};
    let weather: ReturnType<typeof setInterval> | null = null;

    // Tunda fetch sekunder ~500 ms agar hidrasi & muatan awal peta tidak terganggu
    const bootTimer = setTimeout(() => {
      const loadWeather = async () => {
        try {
          const w = (await (await fetch("/api/weather")).json()) as Weather;
          st().setWeather(w);
        } catch {
          /* offline: biarkan */
        }
      };
      void loadWeather();
      weather = setInterval(loadWeather, 15 * 60_000);

      void realtime.fetchActiveReports().then((r) => st().setReports(r));
      unsub = realtime.subscribe(
        (r) => st().upsertReport(r),
        (p) => st().upsertPing(p),
      );

      if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      }
    }, 500);

    const cleanup = setInterval(() => st().cleanup(), 30_000);

    return () => {
      clearTimeout(bootTimer);
      clearInterval(clock);
      if (weather) clearInterval(weather);
      clearInterval(cleanup);
      unsub();
    };
  }, []);

  return null;
}
