import * as turf from "@turf/turf";
import { NETS, STOPS, STOP_BY_ID } from "@/lib/transit/network";
import type { RouteLeg, RouteOption } from "@/types/transit";

interface LngLat {
  lng: number;
  lat: number;
}

const WALK_KMH = 4.5;
const DETOUR = 1.3;
const MAX_ACCESS_KM = 2;
const MAX_TRANSFER_WALK_KM = 0.8;
const MAX_DIRECT_WALK_KM = 1.5;
const RUPIAH_PER_MIN = 50;

type Kind = "fastest" | "cheapest";

interface Edge {
  to: number;
  minutes: number;
  fare: number;
  type: "WALK" | "RIDE" | "BOARD" | "ALIGHT";
  routeIdx?: number;
  fromStop?: string;
  toStop?: string;
}

// ---- Graf statis: node = (stop, route|null) ----
const nodeKey = (stopId: string, routeIdx: number) => `${stopId}|${routeIdx}`; // routeIdx -1 = berjalan
const nodeIndex = new Map<string, number>();
const nodes: { stopId: string; routeIdx: number }[] = [];
const edges: Edge[][] = [];

function addNode(stopId: string, routeIdx: number) {
  const k = nodeKey(stopId, routeIdx);
  if (!nodeIndex.has(k)) {
    nodeIndex.set(k, nodes.length);
    nodes.push({ stopId, routeIdx });
    edges.push([]);
  }
  return nodeIndex.get(k)!;
}

function walkMinutes(km: number) {
  return ((km * DETOUR) / WALK_KMH) * 60;
}

function distKm(a: LngLat, b: LngLat) {
  return turf.distance([a.lng, a.lat], [b.lng, b.lat], { units: "kilometers" });
}

let built = false;
function buildGraph() {
  if (built) return;
  built = true;
  for (const s of STOPS) addNode(s.id, -1);
  NETS.forEach((net, ri) => {
    const r = net.route;
    r.stopIds.forEach((sid) => addNode(sid, ri));
    r.stopIds.forEach((sid, i) => {
      const here = nodeIndex.get(nodeKey(sid, ri))!;
      const walk = nodeIndex.get(nodeKey(sid, -1))!;
      edges[walk].push({ to: here, minutes: r.headwayMin / 2, fare: r.fareIdr, type: "BOARD", routeIdx: ri, fromStop: sid, toStop: sid });
      edges[here].push({ to: walk, minutes: 0, fare: 0, type: "ALIGHT", fromStop: sid, toStop: sid });
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= r.stopIds.length) continue;
        const km = Math.abs(net.stopKm[j] - net.stopKm[i]);
        edges[here].push({
          to: nodeIndex.get(nodeKey(r.stopIds[j], ri))!,
          minutes: (km / r.speedKmh) * 60 + r.dwellSec / 60,
          fare: 0,
          type: "RIDE",
          routeIdx: ri,
          fromStop: sid,
          toStop: r.stopIds[j],
        });
      }
    });
  });
  // pindah halte dengan jalan kaki
  for (const a of STOPS) {
    for (const b of STOPS) {
      if (a.id === b.id) continue;
      const d = distKm(a, b);
      if (d <= MAX_TRANSFER_WALK_KM) {
        edges[nodeIndex.get(nodeKey(a.id, -1))!].push({
          to: nodeIndex.get(nodeKey(b.id, -1))!,
          minutes: walkMinutes(d),
          fare: 0,
          type: "WALK",
          fromStop: a.id,
          toStop: b.id,
        });
      }
    }
  }
}

interface Label {
  cost: number;
  minutes: number;
  fare: number;
  prev: number;
  edge: Edge | null;
  accessFrom?: string; // stop awal dari asal
}

function search(from: LngLat, to: LngLat, kind: Kind): RouteOption | null {
  const costOf = (m: number, f: number) => (kind === "fastest" ? m : f + m * RUPIAH_PER_MIN);
  const N = nodes.length;
  const best: Label[] = new Array(N);
  const done = new Array<boolean>(N).fill(false);
  const queue: number[] = [];

  for (const s of STOPS) {
    const d = distKm(from, s);
    if (d > MAX_ACCESS_KM) continue;
    const idx = nodeIndex.get(nodeKey(s.id, -1))!;
    const m = walkMinutes(d);
    best[idx] = { cost: costOf(m, 0), minutes: m, fare: 0, prev: -1, edge: null, accessFrom: s.id };
    queue.push(idx);
  }

  // tujuan akhir: dari node jalan di stop dekat tujuan
  let goalNode = -1;
  let goalLabel: Label | null = null;
  const egress = new Map<number, number>();
  for (const s of STOPS) {
    const d = distKm(to, s);
    if (d <= MAX_ACCESS_KM) egress.set(nodeIndex.get(nodeKey(s.id, -1))!, d);
  }

  while (queue.length) {
    let qi = 0;
    for (let i = 1; i < queue.length; i++) if (best[queue[i]].cost < best[queue[qi]].cost) qi = i;
    const u = queue.splice(qi, 1)[0];
    if (done[u]) continue;
    done[u] = true;
    const lu = best[u];
    const eg = egress.get(u);
    if (eg !== undefined) {
      const m = lu.minutes + walkMinutes(eg);
      const c = costOf(m, lu.fare);
      if (!goalLabel || c < goalLabel.cost) {
        goalLabel = { cost: c, minutes: m, fare: lu.fare, prev: u, edge: null };
        goalNode = u;
      }
    }
    for (const e of edges[u]) {
      if (done[e.to]) continue;
      const m = lu.minutes + e.minutes;
      const f = lu.fare + e.fare;
      const c = costOf(m, f);
      if (!best[e.to] || c < best[e.to].cost) {
        best[e.to] = { cost: c, minutes: m, fare: f, prev: u, edge: e };
        queue.push(e.to);
      }
    }
  }

  const directKm = distKm(from, to);
  const directOk = directKm <= MAX_DIRECT_WALK_KM;
  const directMin = walkMinutes(directKm);
  if (directOk && (!goalLabel || costOf(directMin, 0) <= goalLabel.cost)) {
    return {
      kind,
      totalMinutes: Math.round(directMin),
      totalFare: 0,
      transfers: 0,
      legs: [
        {
          type: "WALK",
          fromName: "Lokasi asal",
          toName: "Tujuan",
          minutes: Math.round(directMin),
          fare: 0,
          geometry: [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ],
        },
      ],
    };
  }
  if (!goalLabel) return null;

  // rekonstruksi
  const chain: Edge[] = [];
  let cur = goalNode;
  while (best[cur].prev !== -1) {
    chain.push(best[cur].edge!);
    cur = best[cur].prev;
  }
  chain.reverse();
  const startStop = best[cur].accessFrom!;
  const startWalk = walkMinutes(distKm(from, STOP_BY_ID.get(startStop)!));
  const endStop = nodes[goalNode].stopId;
  const endWalk = walkMinutes(distKm(to, STOP_BY_ID.get(endStop)!));

  const name = (id: string) => STOP_BY_ID.get(id)?.name ?? id;
  const legs: RouteLeg[] = [];
  const st0 = STOP_BY_ID.get(startStop)!;
  legs.push({
    type: "WALK",
    fromName: "Lokasi asal",
    toName: st0.name,
    minutes: Math.max(1, Math.round(startWalk)),
    fare: 0,
    geometry: [
      [from.lng, from.lat],
      [st0.lng, st0.lat],
    ],
  });

  let pendingWait = 0;
  let pendingFare = 0;
  let ride: { ri: number; from: string; to: string; minutes: number } | null = null;
  const flush = () => {
    if (!ride) return;
    const net = NETS[ride.ri];
    const a = STOP_BY_ID.get(ride.from)!;
    const b = STOP_BY_ID.get(ride.to)!;
    const sl = turf.lineSlice([a.lng, a.lat], [b.lng, b.lat], net.line);
    legs.push({
      type: "RIDE",
      mode: net.route.mode,
      routeCode: net.route.code,
      color: net.route.color,
      fromName: name(ride.from),
      toName: name(ride.to),
      minutes: Math.max(1, Math.round(ride.minutes + pendingWait)),
      fare: pendingFare,
      geometry: sl.geometry.coordinates as [number, number][],
    });
    ride = null;
    pendingWait = 0;
    pendingFare = 0;
  };

  for (const e of chain) {
    if (e.type === "BOARD") {
      flush();
      pendingWait = e.minutes;
      pendingFare = e.fare;
      ride = { ri: e.routeIdx!, from: e.fromStop!, to: e.fromStop!, minutes: 0 };
    } else if (e.type === "RIDE" && ride) {
      ride.to = e.toStop!;
      ride.minutes += e.minutes;
    } else if (e.type === "ALIGHT") {
      flush();
    } else if (e.type === "WALK") {
      flush();
      const a = STOP_BY_ID.get(e.fromStop!)!;
      const b = STOP_BY_ID.get(e.toStop!)!;
      legs.push({
        type: "WALK",
        fromName: a.name,
        toName: b.name,
        minutes: Math.max(1, Math.round(e.minutes)),
        fare: 0,
        geometry: [
          [a.lng, a.lat],
          [b.lng, b.lat],
        ],
      });
    }
  }
  flush();
  const en = STOP_BY_ID.get(endStop)!;
  legs.push({
    type: "WALK",
    fromName: en.name,
    toName: "Tujuan",
    minutes: Math.max(1, Math.round(endWalk)),
    fare: 0,
    geometry: [
      [en.lng, en.lat],
      [to.lng, to.lat],
    ],
  });

  const rides = legs.filter((l) => l.type === "RIDE");
  return {
    kind,
    totalMinutes: legs.reduce((s, l) => s + l.minutes, 0),
    totalFare: rides.reduce((s, l) => s + l.fare, 0),
    transfers: Math.max(0, rides.length - 1),
    legs,
  };
}

export function planRoutes(from: LngLat, to: LngLat): { fastest: RouteOption | null; cheapest: RouteOption | null } {
  buildGraph();
  return { fastest: search(from, to, "fastest"), cheapest: search(from, to, "cheapest") };
}
