/** Fase matahari WIB (UTC+7) untuk pencahayaan dinamis — lihat SKILL §5. */
export type SolarPhase = "dawn" | "day" | "golden" | "night";

export interface SolarLook {
  phase: SolarPhase;
  isDay: boolean;
  sky: string; // CSS gradient (langit/horizon)
  dimColor: string;
  dimOpacity: number;
  buildingColor: string;
  lightColor: string;
  lightIntensity: number;
  ambient: number;
  sun: number;
  sunColor: number;
  night: number; // 0..1, untuk lampu armada
}

const H = (h: number, m = 0) => h * 3600 + m * 60;

export function phaseAt(simSec: number): SolarPhase {
  if (simSec >= H(5, 30) && simSec < H(7)) return "dawn";
  if (simSec >= H(7) && simSec < H(16, 30)) return "day";
  if (simSec >= H(16, 30) && simSec < H(18, 15)) return "golden";
  return "night";
}

export function solarLook(simSec: number, theme: "auto" | "day" | "night"): SolarLook {
  const phase: SolarPhase = theme === "day" ? "day" : theme === "night" ? "night" : phaseAt(simSec);
  switch (phase) {
    case "dawn":
      return {
        phase, isDay: true,
        sky: "linear-gradient(#a9c7f2 0%, #f6d9cf 100%)",
        dimColor: "#ffd6c0", dimOpacity: 0.1, buildingColor: "#e6dcdc",
        lightColor: "#ffe2cc", lightIntensity: 0.4, ambient: 0.95, sun: 0.9, sunColor: 0xffe2cc, night: 0.1,
      };
    case "golden":
      return {
        phase, isDay: true,
        sky: "linear-gradient(#5b5aa8 0%, #ffb27a 100%)",
        dimColor: "#ff9a4a", dimOpacity: 0.14, buildingColor: "#ead3b8",
        lightColor: "#ffb36b", lightIntensity: 0.55, ambient: 0.8, sun: 1.0, sunColor: 0xffb36b, night: 0.35,
      };
    case "night":
      return {
        phase, isDay: false,
        sky: "linear-gradient(#0b1020 0%, #1b2447 100%)",
        dimColor: "#0b1020", dimOpacity: 0.3, buildingColor: "#3b4b6b",
        lightColor: "#9fb4ff", lightIntensity: 0.45, ambient: 0.85, sun: 0.65, sunColor: 0xb8c7ff, night: 1,
      };
    default:
      return {
        phase, isDay: true,
        sky: "linear-gradient(#8fc5ff 0%, #eaf3ff 100%)",
        dimColor: "#ffffff", dimOpacity: 0, buildingColor: "#dfe3ea",
        lightColor: "#ffffff", lightIntensity: 0.35, ambient: 1.0, sun: 1.2, sunColor: 0xffffff, night: 0,
      };
  }
}
