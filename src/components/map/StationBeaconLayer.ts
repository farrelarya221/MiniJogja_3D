import * as THREE from "three";
import { STOPS } from "@/lib/transit/network";
import { toLocalMeters } from "@/lib/geo/mercatorSync";
import { stopStatus } from "@/store/useTransitStore";
import type { LiveReport } from "@/types/transit";

const COLORS = { ok: 0x22c55e, busy: 0xfacc15, heavy: 0xef4444 };

interface Beacon {
  stopId: string;
  root: THREE.Group;
  pillar: THREE.Mesh;
  ring: THREE.Mesh;
}

/** Beacon 3D + pulse ring kepadatan di tiap stasiun/halte (dirender di scene Three yang sama). */
export function createBeaconLayer() {
  const group = new THREE.Group();
  const pillarGeo = new THREE.CylinderGeometry(5, 5, 48, 12);
  pillarGeo.rotateX(Math.PI / 2); // berdiri tegak pada sumbu z (atas)
  pillarGeo.translate(0, 0, 24);
  const ringGeo = new THREE.RingGeometry(18, 24, 40);
  const beacons: Beacon[] = [];

  for (const s of STOPS) {
    const root = new THREE.Group();
    const [x, y] = toLocalMeters(s.lng, s.lat);
    root.position.set(x, y, 0);
    const pillar = new THREE.Mesh(
      pillarGeo,
      new THREE.MeshBasicMaterial({ color: COLORS.ok, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: COLORS.ok,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    ring.position.z = 0.5;
    pillar.frustumCulled = false;
    ring.frustumCulled = false;
    root.add(pillar, ring);
    group.add(root);
    beacons.push({ stopId: s.id, root, pillar, ring });
  }

  let lastReports: LiveReport[] | null = null;
  const status = new Map<string, "ok" | "busy" | "heavy">();
  let lastFlash: string | null = null;
  let flashT0 = 0;

  return {
    group,
    update(scale: number, nowMs: number, reports: LiveReport[], flashId: string | null) {
      if (reports !== lastReports) {
        lastReports = reports;
        for (const b of beacons) status.set(b.stopId, stopStatus(reports, b.stopId));
      }
      if (flashId && flashId !== lastFlash) flashT0 = nowMs;
      lastFlash = flashId;
      const t = nowMs / 1000;
      for (const b of beacons) {
        const st = status.get(b.stopId) ?? "ok";
        const col = COLORS[st];
        (b.pillar.material as THREE.MeshBasicMaterial).color.setHex(col);
        const rm = b.ring.material as THREE.MeshBasicMaterial;
        rm.color.setHex(col);
        let ringScale = 1;
        let op = 0.55;
        if (st === "heavy") {
          const p = (t * 1.2) % 1;
          ringScale = 1 + p * 1.2;
          op = 0.8 * (1 - p);
        } else if (st === "busy") {
          ringScale = 1 + 0.08 * Math.sin(t * 2);
        }
        if (flashId === b.stopId && nowMs - flashT0 < 1400) {
          const p = ((nowMs - flashT0) / 700) % 1;
          ringScale = 1 + p * 1.6;
          op = 1 - p * 0.7;
        }
        rm.opacity = op;
        b.ring.scale.setScalar(ringScale);
        b.root.scale.setScalar(scale);
      }
    },
    dispose() {
      pillarGeo.dispose();
      ringGeo.dispose();
      for (const b of beacons) {
        (b.pillar.material as THREE.Material).dispose();
        (b.ring.material as THREE.Material).dispose();
      }
    },
  };
}
