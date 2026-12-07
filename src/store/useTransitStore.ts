import { create } from "zustand";
import type {
  ActivePing,
  CameraMode,
  LiveReport,
  ModeFilter,
  RouteOption,
  SheetKind,
  ThemePref,
  Weather,
} from "@/types/transit";

interface TransitState {
  // mapState
  is3D: boolean;
  theme: ThemePref;
  modeFilter: ModeFilter;
  userLocation: { lng: number; lat: number } | null;
  // transitData
  reports: LiveReport[];
  pings: Record<string, ActivePing>;
  weather: Weather | null;
  activeCount: number;
  // timeControl
  clockLabel: string;
  isDay: boolean;
  // uiSheet
  sheet: SheetKind;
  selectedStopId: string | null;
  selectedVehicleId: string | null;
  selectedCctvId: string | null;
  showCctv: boolean;
  cameraMode: CameraMode;
  routeResult: RouteOption | null;
  toast: string | null;
  flashStopId: string | null;
  sharingGps: boolean;

  set3D: (v: boolean) => void;
  setTheme: (t: ThemePref) => void;
  setModeFilter: (m: ModeFilter) => void;
  setUserLocation: (p: { lng: number; lat: number } | null) => void;
  setReports: (r: LiveReport[]) => void;
  upsertReport: (r: LiveReport) => void;
  upsertPing: (p: ActivePing) => void;
  cleanup: () => void;
  setWeather: (w: Weather) => void;
  setActiveCount: (n: number) => void;
  setClock: (label: string, isDay: boolean) => void;
  openStop: (id: string) => void;
  openVehicle: (id: string) => void;
  openCctv: (id: string) => void;
  setShowCctv: (v: boolean) => void;
  openSheet: (s: SheetKind) => void;
  closeSheet: () => void;
  setCameraMode: (m: CameraMode) => void;
  setRouteResult: (r: RouteOption | null) => void;
  showToast: (msg: string | null) => void;
  flashStop: (id: string | null) => void;
  setSharingGps: (v: boolean) => void;
}

const isLive = (r: LiveReport) => Date.parse(r.expires_at) > Date.now();

export const useTransitStore = create<TransitState>((set) => ({
  is3D: true,
  theme: "auto",
  modeFilter: "ALL",
  userLocation: null,
  reports: [],
  pings: {},
  weather: null,
  activeCount: 0,
  clockLabel: "--:--:--",
  isDay: true,
  sheet: "none",
  selectedStopId: null,
  selectedVehicleId: null,
  selectedCctvId: null,
  showCctv: true,
  cameraMode: "none",
  routeResult: null,
  toast: null,
  flashStopId: null,
  sharingGps: false,

  set3D: (is3D) => set({ is3D }),
  setTheme: (theme) => set({ theme }),
  setModeFilter: (modeFilter) => set({ modeFilter }),
  setUserLocation: (userLocation) => set({ userLocation }),
  setReports: (reports) => set({ reports: reports.filter(isLive) }),
  upsertReport: (r) =>
    set((s) => ({ reports: [...s.reports.filter((x) => x.id !== r.id), r].filter(isLive) })),
  upsertPing: (p) => set((s) => ({ pings: { ...s.pings, [p.session_hash]: p } })),
  cleanup: () =>
    set((s) => {
      const pings: Record<string, ActivePing> = {};
      for (const [k, p] of Object.entries(s.pings)) {
        if (Date.now() - Date.parse(p.updated_at) < 120_000) pings[k] = p;
      }
      return { reports: s.reports.filter(isLive), pings };
    }),
  setWeather: (weather) => set({ weather }),
  setActiveCount: (activeCount) => set((s) => (s.activeCount === activeCount ? s : { activeCount })),
  setClock: (clockLabel, isDay) => set({ clockLabel, isDay }),
  openStop: (id) => set({ sheet: "stop", selectedStopId: id, selectedVehicleId: null, cameraMode: "none" }),
  openVehicle: (id) => set({ sheet: "vehicle", selectedVehicleId: id, selectedStopId: null, cameraMode: "none" }),
  openCctv: (id) => set({ sheet: "cctv", selectedCctvId: id, selectedVehicleId: null, cameraMode: "none" }),
  setShowCctv: (showCctv) => set({ showCctv }),
  openSheet: (sheet) => set({ sheet }),
  closeSheet: () =>
    set({ sheet: "none", selectedStopId: null, selectedVehicleId: null, selectedCctvId: null, cameraMode: "none" }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setRouteResult: (routeResult) => set({ routeResult }),
  showToast: (toast) => set({ toast }),
  flashStop: (flashStopId) => set({ flashStopId }),
  setSharingGps: (sharingGps) => set({ sharingGps }),
}));

export type StopStatus = "ok" | "busy" | "heavy";

/** Status stop dari laporan aktif: heavy (merah) > busy (kuning) > ok (hijau). */
export function stopStatus(reports: LiveReport[], stopId: string): StopStatus {
  let st: StopStatus = "ok";
  const now = Date.now();
  for (const r of reports) {
    if (r.stop_id !== stopId || Date.parse(r.expires_at) <= now) continue;
    if (r.report_type === "DISRUPTION" || (r.report_type === "CROWDED" && r.crowd_level >= 3)) return "heavy";
    if (r.report_type === "DELAY" || (r.report_type === "CROWDED" && r.crowd_level >= 2)) st = "busy";
  }
  return st;
}

/** Delay (menit) terbaru per rute dari laporan DELAY aktif. */
export function delayByRoute(reports: LiveReport[]): Record<string, number> {
  const out: Record<string, { at: number; min: number }> = {};
  const now = Date.now();
  for (const r of reports) {
    if (r.report_type !== "DELAY" || !r.route_id || Date.parse(r.expires_at) <= now) continue;
    const at = Date.parse(r.created_at);
    if (!out[r.route_id] || at > out[r.route_id].at) out[r.route_id] = { at, min: r.delay_minutes };
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.min]));
}
