import * as turf from "@turf/turf";
import type { Place, RouteDef, Stop } from "@/types/transit";
import stopsJson from "@/data/seed/stops.json";
import routesJson from "@/data/seed/routes.json";
import placesJson from "@/data/seed/places.json";

export const STOPS = stopsJson as Stop[];
export const ROUTES = routesJson as unknown as RouteDef[];
export const PLACES = placesJson as Place[];
export const STOP_BY_ID = new Map(STOPS.map((s) => [s.id, s]));

export interface Timeline {
  stopKm: number[]; // jarak (km) tiap halte menurut arah perjalanan
  arriveSec: number[];
  departSec: number[];
  totalSec: number;
}

export interface RouteNet {
  route: RouteDef;
  line: ReturnType<typeof turf.lineString>;
  cum: number[]; // jarak kumulatif (km) tiap vertex shape
  lengthKm: number;
  stopKm: number[]; // km halte dari awal rute (urutan stopIds)
  out: Timeline; // arah OUTBOUND
  inb: Timeline; // arah INBOUND (stopIds dibalik)
}

function buildTimeline(stopKm: number[], speedKmh: number, dwellSec: number): Timeline {
  const arriveSec = [0];
  const departSec = [0];
  for (let i = 1; i < stopKm.length; i++) {
    const travel = (Math.abs(stopKm[i] - stopKm[i - 1]) / speedKmh) * 3600;
    const arr = departSec[i - 1] + travel;
    arriveSec.push(arr);
    departSec.push(i === stopKm.length - 1 ? arr : arr + dwellSec);
  }
  return { stopKm, arriveSec, departSec, totalSec: arriveSec[arriveSec.length - 1] };
}

function build(route: RouteDef): RouteNet {
  const line = turf.lineString(route.shape);
  const cum = [0];
  for (let i = 1; i < route.shape.length; i++) {
    cum.push(cum[i - 1] + turf.distance(route.shape[i - 1], route.shape[i], { units: "kilometers" }));
  }
  const lengthKm = cum[cum.length - 1];
  let prev = 0;
  const stopKm = route.stopIds.map((id) => {
    const s = STOP_BY_ID.get(id)!;
    const np = turf.nearestPointOnLine(line, [s.lng, s.lat], { units: "kilometers" });
    const km = Math.max(prev, Number(np.properties.location ?? 0));
    prev = km;
    return km;
  });
  const rev = stopKm.map((k) => lengthKm - k).reverse();
  return {
    route,
    line,
    cum,
    lengthKm,
    stopKm,
    out: buildTimeline(stopKm, route.speedKmh, route.dwellSec),
    inb: buildTimeline(rev, route.speedKmh, route.dwellSec),
  };
}

export const NETS: RouteNet[] = ROUTES.map(build);
export const NET_BY_ID = new Map(NETS.map((n) => [n.route.id, n]));

export function hhmmToSec(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 3600 + m * 60;
}

export function fmtClock(sec: number, withSeconds = true): string {
  const s = Math.floor(((sec % 86400) + 86400) % 86400);
  const p = (n: number) => String(n).padStart(2, "0");
  const base = `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}`;
  return withSeconds ? `${base}:${p(s % 60)}` : base;
}

export function routesAtStop(stopId: string): RouteDef[] {
  return ROUTES.filter((r) => r.stopIds.includes(stopId));
}
