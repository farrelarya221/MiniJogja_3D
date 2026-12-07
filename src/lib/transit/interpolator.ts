import { NETS, NET_BY_ID, STOP_BY_ID, hhmmToSec, type RouteNet, type Timeline } from "@/lib/transit/network";
import type { Departure, Direction, RouteDef, VehicleSnapshot } from "@/types/transit";

const DIRS: { dir: Direction; letter: "O" | "I" }[] = [
  { dir: "OUTBOUND", letter: "O" },
  { dir: "INBOUND", letter: "I" },
];

function tripCode(net: RouteNet, depSec: number, letter: string) {
  const h = String(Math.floor(depSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((depSec % 3600) / 60)).padStart(2, "0");
  return `${net.route.code}-${h}${m}-${letter}`;
}

/** Daftar waktu keberangkatan (detik WIB): gunakan jadwal resmi GAPEKA bila ada, atau headway. */
function departureList(r: RouteDef, dir: Direction): number[] {
  const explicit = dir === "OUTBOUND" ? r.departures?.out : r.departures?.inb;
  if (explicit?.length) return explicit.map(hhmmToSec);
  const first = hhmmToSec(r.firstDep);
  const last = hhmmToSec(r.lastDep);
  const step = r.headwayMin * 60;
  const list: number[] = [];
  for (let dep = first; dep <= last; dep += step) list.push(dep);
  return list;
}

/** Posisi jarak tempuh (km di timeline) pada waktu t detik sejak berangkat. */
function distanceAt(tl: Timeline, t: number) {
  const n = tl.stopKm.length;
  if (t <= 0) return { km: tl.stopKm[0], next: 1, eta: tl.arriveSec[1] - t, dwelling: true };
  if (t >= tl.totalSec) return { km: tl.stopKm[n - 1], next: n - 1, eta: 0, dwelling: true };
  for (let i = 1; i < n; i++) {
    if (t < tl.arriveSec[i]) {
      const t0 = tl.departSec[i - 1];
      const f = (t - t0) / Math.max(1, tl.arriveSec[i] - t0);
      const km = tl.stopKm[i - 1] + (tl.stopKm[i] - tl.stopKm[i - 1]) * f;
      return { km, next: i, eta: tl.arriveSec[i] - t, dwelling: false };
    }
    if (t < tl.departSec[i]) return { km: tl.stopKm[i], next: i, eta: 0, dwelling: true };
  }
  return { km: tl.stopKm[n - 1], next: n - 1, eta: 0, dwelling: true };
}

/** Semua armada aktif pada waktu simulasi `simSec` (detik sejak 00:00 WIB). */
export function computeVehicles(simSec: number, delayMinByRoute: Record<string, number> = {}): VehicleSnapshot[] {
  const out: VehicleSnapshot[] = [];
  for (const net of NETS) {
    const r = net.route;
    const delay = (delayMinByRoute[r.id] ?? 0) * 60;
    for (const { dir, letter } of DIRS) {
      const tl = dir === "OUTBOUND" ? net.out : net.inb;
      for (const dep of departureList(r, dir)) {
        const t = simSec - delay - dep;
        // Tampilkan 60 dtk sebelum berangkat (standby di peron awal) s/d tiba di tujuan
        if (t < -60 || t > tl.totalSec) continue;
        const d = distanceAt(tl, Math.max(0, t));
        const headKm = dir === "OUTBOUND" ? d.km : net.lengthKm - d.km;
        const ids = r.stopIds;
        const stopIdx = dir === "OUTBOUND" ? d.next : ids.length - 1 - d.next;
        const code = tripCode(net, dep, letter);
        out.push({
          id: code,
          routeId: r.id,
          tripCode: code,
          mode: r.mode,
          direction: dir,
          headKm,
          nextStopId: ids[stopIdx],
          etaSec: t < 0 ? -t : d.eta,
          dwelling: t < 0 ? true : d.dwelling,
        });
      }
    }
  }
  return out;
}

/** Keberangkatan/kedatangan berikutnya di sebuah stasiun/halte. */
export function nextDepartures(
  stopId: string,
  simSec: number,
  delayMinByRoute: Record<string, number> = {},
  limit = 6,
): Departure[] {
  const res: Departure[] = [];
  for (const net of NETS) {
    const r = net.route;
    const idx = r.stopIds.indexOf(stopId);
    if (idx < 0) continue;
    const delay = (delayMinByRoute[r.id] ?? 0) * 60;
    for (const { dir, letter } of DIRS) {
      const tl = dir === "OUTBOUND" ? net.out : net.inb;
      const i = dir === "OUTBOUND" ? idx : r.stopIds.length - 1 - idx;
      if (i === tl.stopKm.length - 1) continue; // stasiun akhir: tidak ada keberangkatan
      const destId = dir === "OUTBOUND" ? r.stopIds[r.stopIds.length - 1] : r.stopIds[0];
      let added = 0;
      for (const dep of departureList(r, dir)) {
        const arriveSimSec = dep + tl.departSec[i] + delay;
        if (arriveSimSec < simSec) continue;
        res.push({
          routeId: r.id,
          routeCode: r.code,
          color: r.color,
          mode: r.mode,
          destination: STOP_BY_ID.get(destId)?.name ?? "",
          tripCode: tripCode(net, dep, letter),
          arriveSimSec,
        });
        if (++added >= 3) break;
      }
    }
  }
  return res.sort((a, b) => a.arriveSimSec - b.arriveSimSec).slice(0, limit);
}

export { NET_BY_ID };
