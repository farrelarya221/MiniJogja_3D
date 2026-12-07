import { realtime } from "@/lib/supabase/client";
import { useTransitStore } from "@/store/useTransitStore";

/** Mode Penumpang Aktif: kirim lokasi anonim tiap ~4 dtk; berhenti saat tab ditutup. */
let watchId: number | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let last: { lng: number; lat: number; heading: number | null } | null = null;
let hooked = false;

const rand = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");

export function startSharing(routeId: string): boolean {
  if (typeof navigator === "undefined" || !navigator.geolocation) return false;
  stopSharing();
  const sessionHash = rand(8);
  const pingId = crypto.randomUUID();
  last = null;

  watchId = navigator.geolocation.watchPosition(
    (p) => {
      last = {
        lng: p.coords.longitude,
        lat: p.coords.latitude,
        heading: p.coords.heading != null && !Number.isNaN(p.coords.heading) ? p.coords.heading : null,
      };
    },
    () => stopSharing(),
    { enableHighAccuracy: true, maximumAge: 0 },
  );

  timer = setInterval(() => {
    if (!last) return;
    const ping = {
      id: pingId,
      route_id: routeId,
      trip_code: null,
      session_hash: sessionHash,
      lng: last.lng,
      lat: last.lat,
      heading: last.heading,
      updated_at: new Date().toISOString(),
    };
    useTransitStore.getState().upsertPing(ping);
    void realtime.publishPing(ping);
  }, 4000);

  if (!hooked) {
    hooked = true;
    window.addEventListener("pagehide", stopSharing);
  }
  useTransitStore.getState().setSharingGps(true);
  return true;
}

export function stopSharing() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  if (timer) clearInterval(timer);
  watchId = null;
  timer = null;
  last = null;
  useTransitStore.getState().setSharingGps(false);
}
