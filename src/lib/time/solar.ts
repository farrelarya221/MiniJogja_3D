import type { SkySpecification } from "maplibre-gl";

/** Fase matahari WIB (UTC+7) untuk pencahayaan & warna arsitektural lembut. */
export type SolarPhase = "dawn" | "day" | "golden" | "night";

export interface SolarLook {
  phase: SolarPhase;
  isDay: boolean;
  sky: string; // CSS fallback latar kanvas
  skySpec: SkySpecification; // Kabut horizon 3D realistis MapLibre
  dimColor: string;
  dimOpacity: number;
  /** Palet gedung lembut bertingkat menurut tinggi [rendah 5m, sedang 15m, tinggi 32m+] */
  buildingPalette: [string, string, string];
  buildingOpacity: number;
  lightColor: string;
  lightIntensity: number;
  lightPos: [number, number, number]; // [radial, azimuthDeg, polarDeg]
  hemiSky: number;
  hemiGround: number;
  ambient: number;
  sun: number;
  sunColor: number;
  night: number; // 0..1, untuk lampu armada & landmark
}

const H = (h: number, m = 0) => h * 3600 + m * 60;

export function phaseAt(simSec: number): SolarPhase {
  if (simSec >= H(5, 30) && simSec < H(7)) return "dawn";
  if (simSec >= H(7) && simSec < H(16, 15)) return "day";
  if (simSec >= H(16, 15) && simSec < H(18, 15)) return "golden";
  return "night";
}

/** Posisi matahari realistis dari timur (pagi) -> atas (siang) -> barat (sore). */
function sunPosition(simSec: number, phase: SolarPhase): [number, number, number] {
  if (phase === "night") return [1.2, 320, 42];
  const f = Math.min(1, Math.max(0, (simSec - H(6)) / (H(18) - H(6))));
  const azimuth = 92 + f * 180; // 92° (timur) -> 182° (siang) -> 272° (barat)
  const noonDist = Math.abs(f - 0.5) * 2; // 0 saat tengah hari, 1 saat pagi/sore
  const polar = 22 + noonDist * 34; // 22° tegak lembut saat siang, 56° miring saat pagi/senja
  return [1.15, Math.round(azimuth), Math.round(polar)];
}

export function solarLook(simSec: number, theme: "auto" | "day" | "night"): SolarLook {
  const phase: SolarPhase = theme === "day" ? "day" : theme === "night" ? "night" : phaseAt(simSec);
  const effectiveSec = theme === "day" ? H(10, 30) : theme === "night" ? H(21) : simSec;
  const lightPos = sunPosition(effectiveSec, phase);

  switch (phase) {
    case "dawn":
      return {
        phase,
        isDay: true,
        sky: "linear-gradient(#bfd3ee 0%, #f3dfd5 100%)",
        skySpec: {
          "sky-color": "#b7cde9",
          "horizon-color": "#f2dfd4",
          "fog-color": "#ece3dc",
          "sky-horizon-blend": 0.65,
          "horizon-fog-blend": 0.6,
          "fog-ground-blend": 0.32,
        },
        dimColor: "#f7dfd2",
        dimOpacity: 0.06,
        buildingPalette: ["#ece5de", "#e3ddd9", "#d7dbe5"],
        buildingOpacity: 0.92,
        lightColor: "#ffe9d6",
        lightIntensity: 0.32,
        lightPos,
        hemiSky: 0xdbeafe,
        hemiGround: 0xd6ccc2,
        ambient: 0.9,
        sun: 0.75,
        sunColor: 0xffe6cf,
        night: 0.12,
      };
    case "golden":
      return {
        phase,
        isDay: true,
        sky: "linear-gradient(#7d82b8 0%, #f2c6a0 100%)",
        skySpec: {
          "sky-color": "#7b82b5",
          "horizon-color": "#f0c39c",
          "fog-color": "#e7cfc0",
          "sky-horizon-blend": 0.65,
          "horizon-fog-blend": 0.55,
          "fog-ground-blend": 0.35,
        },
        dimColor: "#f5c093",
        dimOpacity: 0.08,
        buildingPalette: ["#ebe0d3", "#e2d4c6", "#d4c8c6"],
        buildingOpacity: 0.92,
        lightColor: "#ffd4a8",
        lightIntensity: 0.38,
        lightPos,
        hemiSky: 0xfde6cc,
        hemiGround: 0xb09b8c,
        ambient: 0.82,
        sun: 0.85,
        sunColor: 0xffcfa0,
        night: 0.35,
      };
    case "night":
      return {
        phase,
        isDay: false,
        sky: "linear-gradient(#0b1020 0%, #1a233d 100%)",
        skySpec: {
          "sky-color": "#0b1020",
          "horizon-color": "#1c2642",
          "fog-color": "#161f36",
          "sky-horizon-blend": 0.55,
          "horizon-fog-blend": 0.6,
          "fog-ground-blend": 0.38,
        },
        dimColor: "#0c1222",
        dimOpacity: 0.28,
        buildingPalette: ["#2a3346", "#333f57", "#3f4e6a"],
        buildingOpacity: 0.88,
        lightColor: "#b8c7eb",
        lightIntensity: 0.3,
        lightPos,
        hemiSky: 0x64748b,
        hemiGround: 0x1e293b,
        ambient: 0.78,
        sun: 0.5,
        sunColor: 0xbac8ea,
        night: 1,
      };
    default:
      return {
        phase,
        isDay: true,
        sky: "linear-gradient(#a8c9eb 0%, #eef2f6 100%)",
        skySpec: {
          "sky-color": "#a5c7ea",
          "horizon-color": "#eaf0f6",
          "fog-color": "#ebeae6",
          "sky-horizon-blend": 0.6,
          "horizon-fog-blend": 0.55,
          "fog-ground-blend": 0.28,
        },
        dimColor: "#ffffff",
        dimOpacity: 0,
        // Krem batu kapur lembut (rumah rendah) -> ivory hangat -> pearl abu lembut (gedung tinggi)
        buildingPalette: ["#eee9e1", "#e5e2db", "#d9dee6"],
        buildingOpacity: 0.92,
        lightColor: "#fffcf5",
        lightIntensity: 0.28,
        lightPos,
        hemiSky: 0xf1f5f9,
        hemiGround: 0xd6d3cd,
        ambient: 0.95,
        sun: 0.9,
        sunColor: 0xfffaf0,
        night: 0,
      };
  }
}
