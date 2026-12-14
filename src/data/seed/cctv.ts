/**
 * Titik CCTV LIVE publik resmi DIY & Kota Yogyakarta yang mengizinkan pemutaran
 * langsung (YouTube embed) di dalam popup MiniJogja 3D.
 * Sumber resmi:
 *  - @JITVPemdaDIY (Diskominfo / JITV Pemda DIY)
 *  - @CCTVPemkotYogyakarta (Diskominfo Pemkot Yogyakarta)
 *  - @IndukFrekom86 (Pantauan Visual Merapi DIY)
 */
export interface CctvPoint {
  id: string;
  name: string;
  shortName: string;
  area: string;
  provider: string;
  lng: number;
  lat: number;
  youtubeVideoId: string;
  /** Kata kunci judul stream untuk sinkronisasi otomatis ID live terbaru di /api/cctv */
  matchChannel?: "JITV" | "PEMKOT";
  matchKeywords?: string[];
}

export const CCTV_PORTAL_PEMKOT = "https://cctv.jogjakota.go.id";
export const CCTV_PORTAL_DIY = "https://mam.jogjaprov.go.id";

export const CCTV_POINTS: CctvPoint[] = [
  {
    id: "cctv-stasiun-tugu",
    name: "Stasiun Yogyakarta (Tugu)",
    shortName: "Stasiun Tugu",
    area: "Kawasan Stasiun Tugu",
    provider: "JITV Pemda DIY",
    lng: 110.3635,
    lat: -7.7892,
    youtubeVideoId: "kyBmQwPxEbg",
    matchChannel: "JITV",
    matchKeywords: ["stasiun tugu"],
  },
  {
    id: "cctv-pasar-kembang",
    name: "Jl. Pasar Kembang (Selatan Tugu)",
    shortName: "Pasar Kembang",
    area: "Sosromenduran – Stasiun Tugu",
    provider: "JITV Pemda DIY",
    lng: 110.3641,
    lat: -7.7898,
    youtubeVideoId: "NXAH9E911ds",
    matchChannel: "JITV",
    matchKeywords: ["pasar kembang"],
  },
  {
    id: "cctv-malioboro",
    name: "Plaza Malioboro",
    shortName: "Malioboro",
    area: "Koridor Pedestrian Jl. Malioboro",
    provider: "JITV Pemda DIY",
    lng: 110.3658,
    lat: -7.7931,
    youtubeVideoId: "30dXMUUDaHc",
    matchChannel: "JITV",
    matchKeywords: ["plaza malioboro", "malioboro"],
  },
  {
    id: "cctv-teteg",
    name: "Margo Utomo – Utara Teteg",
    shortName: "Utara Teteg",
    area: "Perlintasan KA Stasiun Tugu – Malioboro",
    provider: "Pemkot Yogyakarta",
    lng: 110.3663,
    lat: -7.78885,
    youtubeVideoId: "JUI1Wx4E25Q",
    matchChannel: "PEMKOT",
    matchKeywords: ["utara teteg"],
  },
  {
    id: "cctv-wijayabaru",
    name: "Margo Utomo – Wijaya Baru",
    shortName: "Wijaya Baru",
    area: "Utara Stasiun Tugu",
    provider: "Pemkot Yogyakarta",
    lng: 110.36648,
    lat: -7.78765,
    youtubeVideoId: "QG9tPPtnk-o",
    matchChannel: "PEMKOT",
    matchKeywords: ["wijaya baru"],
  },
  {
    id: "cctv-olive",
    name: "Margo Utomo – Selatan Olive",
    shortName: "Selatan Olive",
    area: "Tugu – Margo Utomo",
    provider: "Pemkot Yogyakarta",
    lng: 110.36665,
    lat: -7.78665,
    youtubeVideoId: "ijG22Q85GRg",
    matchChannel: "PEMKOT",
    matchKeywords: ["selatan olive"],
  },
  {
    id: "cctv-gowongan",
    name: "Margo Utomo – Jl. Gowongan Lor",
    shortName: "Gowongan Lor",
    area: "Tugu – Margo Utomo",
    provider: "Pemkot Yogyakarta",
    lng: 110.36685,
    lat: -7.7852,
    youtubeVideoId: "PyMV3BPlcug",
    matchChannel: "PEMKOT",
    matchKeywords: ["gowongan lor"],
  },
  {
    id: "cctv-optic-tugu",
    name: "Margo Utomo – Optic Tugu",
    shortName: "Optic Tugu",
    area: "Tugu – Margo Utomo",
    provider: "Pemkot Yogyakarta",
    lng: 110.36695,
    lat: -7.78405,
    youtubeVideoId: "ghJg364QRkQ",
    matchChannel: "PEMKOT",
    matchKeywords: ["optic tugu"],
  },
  {
    id: "cctv-tugu",
    name: "Simpang Tugu (Pal Putih)",
    shortName: "Simpang Tugu",
    area: "Tugu – Margo Utomo",
    provider: "Pemkot Yogyakarta",
    lng: 110.36706,
    lat: -7.78289,
    youtubeVideoId: "1v52cQ1qJBA",
    matchChannel: "PEMKOT",
    matchKeywords: ["simpang tugu"],
  },
  {
    id: "cctv-tugu-diy",
    name: "Tugu Yogyakarta (Sudut Pemda DIY)",
    shortName: "Tugu DIY",
    area: "Sumbu Filosofi – Tugu Pal Putih",
    provider: "JITV Pemda DIY",
    lng: 110.36745,
    lat: -7.7826,
    youtubeVideoId: "QN24FBr6J9Y",
    matchChannel: "JITV",
    matchKeywords: ["- tugu"],
  },
  {
    id: "cctv-alkid",
    name: "Alun-Alun Kidul (Alkid)",
    shortName: "Alun-Alun Kidul",
    area: "Kraton Yogyakarta",
    provider: "JITV Pemda DIY",
    lng: 110.3632,
    lat: -7.8118,
    youtubeVideoId: "T_wPrSGOXIQ",
    matchChannel: "JITV",
    matchKeywords: ["alun alun kidul", "alun-alun kidul"],
  },
  {
    id: "cctv-merapi",
    name: "View Gunung Merapi",
    shortName: "Gunung Merapi",
    area: "Kaliurang, Pakem, Sleman",
    provider: "Pantauan Visual Merapi DIY",
    lng: 110.4256,
    lat: -7.5947,
    youtubeVideoId: "8X7gHBhD1Tw",
  },
  {
    id: "cctv-sadeng",
    name: "Pantai Sadeng",
    shortName: "Pantai Sadeng",
    area: "Girisubo, Gunungkidul",
    provider: "JITV Pemda DIY",
    lng: 110.7997,
    lat: -8.1903,
    youtubeVideoId: "oqQkQj4ggJo",
    matchChannel: "JITV",
    matchKeywords: ["pantai sadeng"],
  },
];

export const CCTV_BY_ID = new Map(CCTV_POINTS.map((c) => [c.id, c]));

/** CCTV LIVE terdekat dari stasiun/halte (meter). */
export function nearestCctv(lng: number, lat: number, maxM = 800): { cctv: CctvPoint; distanceM: number } | null {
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
