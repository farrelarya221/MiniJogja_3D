import * as THREE from "three";
import { toLocalMeters } from "@/lib/geo/mercatorSync";

const DROPS = 1400;

/** Hujan 3D ringan: garis-garis jatuh di sekitar pusat peta. */
export function createRainLayer() {
  const pos = new Float32Array(DROPS * 6);
  const seed = new Float32Array(DROPS * 3);
  for (let i = 0; i < DROPS; i++) {
    seed[i * 3] = Math.random() - 0.5;
    seed[i * 3 + 1] = Math.random() - 0.5;
    seed[i * 3 + 2] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xaec6ff, transparent: true, opacity: 0.55, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.visible = false;

  return {
    object: lines,
    update(centerLng: number, centerLat: number, scale: number, active: boolean, tSec: number) {
      lines.visible = active;
      if (!active) return;
      const [cx, cy] = toLocalMeters(centerLng, centerLat);
      lines.position.set(cx, cy, 0);
      const box = 700 * scale;
      const height = 260 * scale;
      const len = 7 * scale;
      for (let i = 0; i < DROPS; i++) {
        const x = seed[i * 3] * box;
        const y = seed[i * 3 + 1] * box;
        const z = height * (1 - ((seed[i * 3 + 2] + tSec * 0.9) % 1));
        const o = i * 6;
        pos[o] = x;
        pos[o + 1] = y;
        pos[o + 2] = z;
        pos[o + 3] = x + len * 0.12;
        pos[o + 4] = y;
        pos[o + 5] = z + len;
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
