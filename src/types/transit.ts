export type Mode = "KRL" | "KA_BANDARA" | "TRANSJOGJA";
export type Direction = "OUTBOUND" | "INBOUND";
export type DataSource = "SCHEDULE" | "LIVE_GPS";
export type ReportType = "CROWDED" | "DELAY" | "PASSED" | "DISRUPTION" | "NORMAL";
export type CameraMode = "none" | "follow" | "heli" | "cab";
export type SheetKind = "none" | "stop" | "vehicle" | "route" | "report" | "cctv";
export type ThemePref = "auto" | "day" | "night";
export type ModeFilter = "ALL" | Mode;

export interface Stop {
  id: string;
  name: string;
  type: "STATION" | "SHELTER";
  lng: number;
  lat: number;
  isTransferHub: boolean;
}

export interface RouteDef {
  id: string;
  code: string;
  name: string;
  mode: Mode;
  color: string;
  fareIdr: number;
  headwayMin: number;
  speedKmh: number;
  dwellSec: number;
  cars: number;
  firstDep: string;
  lastDep: string;
  departures?: { out: string[]; inb: string[] };
  stopIds: string[];
  shape: [number, number][];
}

export interface Place {
  id: string;
  name: string;
  lng: number;
  lat: number;
}

/** Snapshot hasil interpolasi jadwal (belum di-merge dengan GPS). */
export interface VehicleSnapshot {
  id: string;
  routeId: string;
  tripCode: string;
  mode: Mode;
  direction: Direction;
  headKm: number;
  nextStopId: string;
  etaSec: number;
  dwelling: boolean;
}

/** State mutable per-frame; disimpan di vehicleRegistry (di luar React). */
export interface VehicleRenderState {
  id: string;
  routeId: string;
  tripCode: string;
  mode: Mode;
  direction: Direction;
  color: string;
  cars: number;
  headKm: number;
  targetKm: number;
  lng: number;
  lat: number;
  bearing: number;
  source: DataSource;
  nextStopId: string;
  etaSec: number;
  dwelling: boolean;
  transition: number;
}

export interface LiveReport {
  id: string;
  stop_id: string;
  route_id: string | null;
  report_type: ReportType;
  crowd_level: number;
  delay_minutes: number;
  note: string | null;
  upvotes: number;
  expires_at: string;
  created_at: string;
}

export interface ActivePing {
  id: string;
  route_id: string;
  trip_code: string | null;
  session_hash: string;
  lng: number;
  lat: number;
  heading: number | null;
  updated_at: string;
}

export interface Departure {
  routeId: string;
  routeCode: string;
  color: string;
  mode: Mode;
  destination: string;
  tripCode: string;
  arriveSimSec: number;
}

export interface RouteLeg {
  type: "WALK" | "RIDE";
  mode?: Mode;
  routeCode?: string;
  color?: string;
  fromName: string;
  toName: string;
  minutes: number;
  fare: number;
  geometry: [number, number][];
}

export interface RouteOption {
  kind: "fastest" | "cheapest";
  totalMinutes: number;
  totalFare: number;
  transfers: number;
  legs: RouteLeg[];
}

export interface Weather {
  ok: boolean;
  temperature?: number;
  code?: number;
  precipitation?: number;
}
