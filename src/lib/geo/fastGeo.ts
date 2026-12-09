/**
 * Utilitas geospasial ringan tanpa alokasi GeoJSON untuk client bundle (60 FPS).
 * Menggantikan import penuh `@turf/turf` di sisi browser agar ukuran JS & TBT jauh lebih rendah.
 */
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const EARTH_KM = 6371.0088;

/** Jarak Haversine (km) antara dua titik [lng, lat]. */
export function distKm(a: readonly [number, number], b: readonly [number, number]): number {
  const dLat = (b[1] - a[1]) * RAD;
  const dLng = (b[0] - a[0]) * RAD;
  const sinLat = Math.sin(dLat * 0.5);
  const sinLng = Math.sin(dLng * 0.5);
  const h = sinLat * sinLat + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * sinLng * sinLng;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Arah kompas (derajat 0..360 dari utara) dari titik a ke b. */
export function bearingDeg(a: readonly [number, number], b: readonly [number, number]): number {
  const lat1 = a[1] * RAD;
  const lat2 = b[1] * RAD;
  const dLng = (b[0] - a[0]) * RAD;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return Math.atan2(y, x) * DEG;
}

/** Proyeksi titik [lng, lat] terdekat ke polyline beserta jarak dari awal garis (km) & offset (km). */
export function nearestOnPolyline(
  coords: readonly [number, number][],
  cumKm: readonly number[],
  pt: readonly [number, number],
): { km: number; distKm: number } {
  const cosLat = Math.cos(pt[1] * RAD);
  let bestDist2 = Infinity;
  let bestKm = 0;
  let bestProjLng = coords[0][0];
  let bestProjLat = coords[0][1];

  for (let i = 0; i < coords.length - 1; i++) {
    const ax = coords[i][0] * cosLat;
    const ay = coords[i][1];
    const bx = coords[i + 1][0] * cosLat;
    const by = coords[i + 1][1];
    const px = pt[0] * cosLat;
    const py = pt[1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const qx = ax + t * dx;
    const qy = ay + t * dy;
    const d2 = (px - qx) * (px - qx) + (py - qy) * (py - qy);
    if (d2 < bestDist2) {
      bestDist2 = d2;
      bestKm = cumKm[i] + t * (cumKm[i + 1] - cumKm[i]);
      bestProjLng = coords[i][0] + t * (coords[i + 1][0] - coords[i][0]);
      bestProjLat = coords[i][1] + t * (coords[i + 1][1] - coords[i][1]);
    }
  }
  return { km: bestKm, distKm: distKm(pt, [bestProjLng, bestProjLat]) };
}

/** Potong polyline di antara dua titik (pengganti turf.lineSlice). */
export function slicePolyline(
  coords: readonly [number, number][],
  cumKm: readonly number[],
  fromPt: readonly [number, number],
  toPt: readonly [number, number],
): [number, number][] {
  const a = nearestOnPolyline(coords, cumKm, fromPt).km;
  const b = nearestOnPolyline(coords, cumKm, toPt).km;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const out: [number, number][] = [];

  const sample = (km: number): [number, number] => {
    let i = 0;
    while (i < cumKm.length - 2 && cumKm[i + 1] < km) i++;
    const seg = cumKm[i + 1] - cumKm[i];
    const f = seg > 0 ? Math.min(1, Math.max(0, (km - cumKm[i]) / seg)) : 0;
    return [
      coords[i][0] + (coords[i + 1][0] - coords[i][0]) * f,
      coords[i][1] + (coords[i + 1][1] - coords[i][1]) * f,
    ];
  };

  out.push(sample(lo));
  for (let i = 0; i < coords.length; i++) {
    if (cumKm[i] > lo && cumKm[i] < hi) out.push(coords[i]);
  }
  out.push(sample(hi));
  if (a > b) out.reverse();
  return out;
}
