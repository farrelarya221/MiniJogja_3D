import type { Place, RouteDef, Stop } from "@/types/transit";
import stopsJson from "./stops.json";
import routesJson from "./routes.json";
import placesJson from "./places.json";

export type LandmarkKind = "TUGU" | "STASIUN_TUGU" | "PRAMBANAN";

export interface JogjaLandmark {
  id: string;
  name: string;
  subtitle: string;
  kind: LandmarkKind;
  lng: number;
  lat: number;
  bearingDeg: number;
}

/**
 * Data lokal transit Yogyakarta (sebelum/pendamping Supabase):
 * - KRL Commuter Line Jogja–Solo (Tugu, Lempuyangan, Maguwo, Brambanan, Klaten, Purwosari, Solo Balapan, s/d Palur)
 * - KA Bandara YIA (Stasiun Tugu – Wates – Bandara YIA)
 * - TransJogja Koridor 1A, 2A/2B, dan 3A/3B (geometri jalan OSM/OSRM)
 */
export const JOGJA_STOPS: Stop[] = stopsJson as Stop[];
export const JOGJA_ROUTES: RouteDef[] = routesJson as unknown as RouteDef[];
export const JOGJA_PLACES: Place[] = placesJson as Place[];

/** 3 landmark procedural 3D ringan khas Yogyakarta. */
export const JOGJA_LANDMARKS: JogjaLandmark[] = [
  {
    id: "lm-tugu",
    name: "Tugu Pal Putih (Tugu Jogja)",
    subtitle: "Sumbu Filosofi Yogyakarta",
    kind: "TUGU",
    lng: 110.36706,
    lat: -7.78289,
    bearingDeg: 0,
  },
  {
    id: "lm-stasiun-tugu",
    name: "Bangunan Cagar Budaya Stasiun Tugu",
    subtitle: "Fasad Art Deco Stasiun Yogyakarta",
    kind: "STASIUN_TUGU",
    lng: 110.36346,
    lat: -7.78902,
    bearingDeg: 95,
  },
  {
    id: "lm-prambanan",
    name: "Candi Prambanan",
    subtitle: "Siluet Trimurti (Siwa, Brahma, Wisnu)",
    kind: "PRAMBANAN",
    lng: 110.49145,
    lat: -7.75202,
    bearingDeg: 0,
  },
];
