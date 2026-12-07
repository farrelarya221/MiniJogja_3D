import type { Map as MapLibreMap } from "maplibre-gl";

let instance: MapLibreMap | null = null;

export function setMapInstance(m: MapLibreMap | null) {
  instance = m;
}

export function getMap(): MapLibreMap | null {
  return instance;
}
