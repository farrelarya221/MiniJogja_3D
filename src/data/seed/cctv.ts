/**
 * Titik CCTV LIVE resmi Pemkot Yogyakarta (@CCTVPemkotYogyakarta) yang mendukung
 * pemutaran langsung (embed) di dalam popup MiniJogja 3D.
 */
export interface CctvPoint {
  id: string;
  name: string;
  shortName: string;
  area: string;
  lng: number;
  lat: number;
  youtubeVideoId: string;
}

export const CCTV_PORTAL_PEMKOT = "https://cctv.jogjakota.go.id";
export const CCTV_PORTAL_DIY = "https://mam.jogjaprov.go.id";

export const CCTV_POINTS: CctvPoint[] = [
  {
    id: "cctv-tugu",
    name: "Simpang Tugu (Pal Putih)",
    shortName: "Simpang Tugu",
    area: "Tugu – Margo Utomo",
    lng: 110.36706,
    lat: -7.78289,
    youtubeVideoId: "1v52cQ1qJBA",
  },
  {
    id: "cctv-optic-tugu",
    name: "Margo Utomo – Optic Tugu",
    shortName: "Optic Tugu",
    area: "Tugu – Margo Utomo",
    lng: 110.36695,
    lat: -7.78405,
    youtubeVideoId: "ghJg364QRkQ",
  },
  {
    id: "cctv-gowongan",
    name: "Margo Utomo – Jl. Gowongan Lor",
    shortName: "Gowongan Lor",
    area: "Tugu – Margo Utomo",
    lng: 110.36685,
    lat: -7.7852,
    youtubeVideoId: "PyMV3BPlcug",
  },
  {
    id: "cctv-olive",
    name: "Margo Utomo – Selatan Olive",
    shortName: "Selatan Olive",
    area: "Tugu – Margo Utomo",
    lng: 110.36665,
    lat: -7.78665,
    youtubeVideoId: "ijG22Q85GRg",
  },
  {
    id: "cctv-wijayabaru",
    name: "Margo Utomo – Wijaya Baru",
    shortName: "Wijaya Baru",
    area: "Utara Stasiun Tugu",
    lng: 110.36648,
    lat: -7.78765,
    youtubeVideoId: "QG9tPPtnk-o",
  },
  {
    id: "cctv-teteg",
    name: "Margo Utomo – Utara Teteg (Stasiun Tugu)",
    shortName: "Utara Teteg",
    area: "Perlintasan KA Stasiun Tugu – Malioboro",
    lng: 110.3663,
    lat: -7.78885,
    youtubeVideoId: "JUI1Wx4E25Q",
  },
];

export const CCTV_BY_ID = new Map(CCTV_POINTS.map((c) => [c.id, c]));

/** CCTV LIVE terdekat dari stasiun/halte (meter). */
export function nearestCctv(lng: number, lat: number, maxM = 750): { cctv: CctvPoint; distanceM: number } | null {
  let best: CctvPoint | null = null;
  let bestD = Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  for (const c of CCTV_POINTS) {
    const dx = (c.lng - lng) * 111_320 * k;
    const dy = (c.lat - lat) * 110_540;
    const d = Math.hypot(dx, dy);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best && bestD <= maxM ? { cctv: best, distanceM: Math.round(bestD) } : null;
}
