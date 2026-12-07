/** Konversi LngLat <-> koordinat Mercator MapLibre, tanpa import maplibre (aman dipakai di server). */
export const SCENE_ORIGIN = { lng: 110.3695, lat: -7.7956 };

const EARTH_CIRCUMFERENCE = 40075016.686;

function mercX(lng: number) {
  return (180 + lng) / 360;
}
function mercY(lat: number) {
  return (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360;
}

/** Ukuran 1 meter dalam satuan Mercator pada lintang origin. */
export const METER_UNIT = 1 / (EARTH_CIRCUMFERENCE * Math.cos((SCENE_ORIGIN.lat * Math.PI) / 180));
export const ORIGIN_MERC = { x: mercX(SCENE_ORIGIN.lng), y: mercY(SCENE_ORIGIN.lat) };

/** Posisi (timur, utara, atas) dalam meter relatif terhadap SCENE_ORIGIN. */
export function toLocalMeters(lng: number, lat: number, altitudeMeters = 0): [number, number, number] {
  return [
    (mercX(lng) - ORIGIN_MERC.x) / METER_UNIT,
    -(mercY(lat) - ORIGIN_MERC.y) / METER_UNIT,
    altitudeMeters,
  ];
}

/** Pola dari SKILL: parameter transform dunia untuk satu titik. */
export function lngLatToWorldMatrix(lng: number, lat: number, altitudeMeters = 0) {
  const x = mercX(lng);
  const y = mercY(lat);
  const scale = 1 / (EARTH_CIRCUMFERENCE * Math.cos((lat * Math.PI) / 180));
  return { translateX: x, translateY: y, translateZ: altitudeMeters * scale, scale };
}
