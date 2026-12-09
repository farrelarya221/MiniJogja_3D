import { bearingDeg } from "@/lib/geo/fastGeo";
import type { RouteNet } from "@/lib/transit/network";

export interface Pose {
  lng: number;
  lat: number;
  bearing: number;
}

/** Titik pada jarak `km` dari awal garis (setara turf.along, tapi O(log n) dan tanpa alokasi GeoJSON). */
export function pointAtKm(net: RouteNet, km: number): [number, number] {
  const { cum } = net;
  const coords = net.route.shape;
  const d = Math.min(Math.max(km, 0), net.lengthKm);
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const seg = cum[hi] - cum[lo];
  const f = seg > 0 ? (d - cum[lo]) / seg : 0;
  return [
    coords[lo][0] + (coords[hi][0] - coords[lo][0]) * f,
    coords[lo][1] + (coords[hi][1] - coords[lo][1]) * f,
  ];
}

/** Arah (derajat dari utara) di km tertentu; `dir` +1 searah awal→akhir, -1 sebaliknya. */
export function bearingAtKm(net: RouteNet, km: number, dir: 1 | -1): number {
  const a = pointAtKm(net, km - 0.004);
  const b = pointAtKm(net, km + 0.004);
  const br = bearingDeg(a, b);
  return dir === 1 ? br : br + 180;
}

/**
 * Pose tiap gerbong (index 0 = kepala). `reversed` = bergerak menuju km mengecil (INBOUND).
 * Tiap gerbong mengikuti rel sehingga menekuk mengikuti tikungan.
 */
export function carPoses(
  net: RouteNet,
  headKm: number,
  cars: number,
  spacingKm: number,
  reversed: boolean,
): Pose[] {
  const poses: Pose[] = [];
  for (let i = 0; i < cars; i++) {
    const carKm = Math.min(
      Math.max(reversed ? headKm + i * spacingKm : headKm - i * spacingKm, 0),
      net.lengthKm,
    );
    const [lng, lat] = pointAtKm(net, carKm);
    poses.push({ lng, lat, bearing: bearingAtKm(net, carKm, reversed ? -1 : 1) });
  }
  return poses;
}
