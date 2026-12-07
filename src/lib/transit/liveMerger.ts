import * as turf from "@turf/turf";
import { NET_BY_ID } from "@/lib/transit/network";
import { bearingAtKm, pointAtKm } from "@/lib/transit/trainArticulation";
import type { ActivePing, VehicleRenderState, VehicleSnapshot } from "@/types/transit";

const PING_FRESH_MS = 90_000;
const MAX_OFF_LINE_KM = 0.3;

interface LiveTarget {
  km: number;
}

function shortestAngle(from: number, to: number) {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

/** Cocokkan ping aktif ke armada (trip_code, lalu terdekat di rute yang sama). */
function matchPings(snaps: VehicleSnapshot[], pings: Iterable<ActivePing>, nowMs: number) {
  const live = new Map<string, LiveTarget>();
  for (const p of pings) {
    if (nowMs - Date.parse(p.updated_at) > PING_FRESH_MS) continue;
    const net = NET_BY_ID.get(p.route_id);
    if (!net) continue;
    const np = turf.nearestPointOnLine(net.line, [p.lng, p.lat], { units: "kilometers" });
    if (Number(np.properties.dist ?? 99) > MAX_OFF_LINE_KM) continue;
    const km = Number(np.properties.location ?? 0);
    let best: VehicleSnapshot | undefined;
    let bestD = Infinity;
    for (const s of snaps) {
      if (s.routeId !== p.route_id || live.has(s.id)) continue;
      if (p.trip_code && s.tripCode === p.trip_code) {
        best = s;
        break;
      }
      if (p.heading != null) {
        const lineBr = bearingAtKm(net, km, s.direction === "OUTBOUND" ? 1 : -1);
        if (Math.abs(shortestAngle(lineBr, p.heading)) > 100) continue;
      }
      const d = Math.abs(s.headKm - km);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    if (best) live.set(best.id, { km });
  }
  return live;
}

/**
 * Gabungkan jadwal + LIVE GPS lalu haluskan (lerp) ke `registry`.
 * Prioritas: ping < 90 dtk => LIVE_GPS, selain itu SCHEDULE.
 */
export function mergeAndSmooth(
  snaps: VehicleSnapshot[],
  pings: Iterable<ActivePing>,
  nowMs: number,
  dtSec: number,
  registry: Map<string, VehicleRenderState>,
) {
  const live = matchPings(snaps, pings, nowMs);
  const seen = new Set<string>();
  for (const s of snaps) {
    seen.add(s.id);
    const net = NET_BY_ID.get(s.routeId);
    if (!net) continue;
    const lt = live.get(s.id);
    const source = lt ? "LIVE_GPS" : "SCHEDULE";
    const targetKm = lt ? lt.km : s.headKm;
    let st = registry.get(s.id);
    if (!st) {
      st = {
        id: s.id,
        routeId: s.routeId,
        tripCode: s.tripCode,
        mode: s.mode,
        direction: s.direction,
        color: net.route.color,
        cars: net.route.cars,
        headKm: targetKm,
        targetKm,
        lng: 0,
        lat: 0,
        bearing: 0,
        source,
        nextStopId: s.nextStopId,
        etaSec: s.etaSec,
        dwelling: s.dwelling,
        transition: 0,
      };
      registry.set(s.id, st);
    }
    if (st.source !== source) st.transition = 1.0; // 800-1200 ms transisi mulus
    st.source = source;
    st.targetKm = targetKm;
    st.nextStopId = s.nextStopId;
    st.etaSec = s.etaSec;
    st.dwelling = s.dwelling;
    if (source === "LIVE_GPS" || st.transition > 0) {
      st.headKm += (targetKm - st.headKm) * Math.min(1, dtSec * 4.5);
      st.transition = Math.max(0, st.transition - dtSec);
    } else {
      st.headKm = targetKm;
    }
    const [lng, lat] = pointAtKm(net, st.headKm);
    const targetBearing = bearingAtKm(net, st.headKm, s.direction === "OUTBOUND" ? 1 : -1);
    st.lng = lng;
    st.lat = lat;
    st.bearing = (st.bearing + shortestAngle(st.bearing, targetBearing) * Math.min(1, dtSec * 4.5) + 360) % 360;
  }
  for (const id of registry.keys()) if (!seen.has(id)) registry.delete(id);
}

export function lerpAngle(from: number, to: number, f: number) {
  return (from + shortestAngle(from, to) * Math.min(1, f) + 360) % 360;
}
