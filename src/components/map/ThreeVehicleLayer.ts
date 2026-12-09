import * as THREE from "three";
import type { CustomLayerInterface, Map as MapLibreMap } from "maplibre-gl";
import { METER_UNIT, ORIGIN_MERC, toLocalMeters } from "@/lib/geo/mercatorSync";
import { getSimSeconds } from "@/lib/time/timeEngine";
import { solarLook } from "@/lib/time/solar";
import { computeVehicles } from "@/lib/transit/interpolator";
import { mergeAndSmooth } from "@/lib/transit/liveMerger";
import { NET_BY_ID } from "@/lib/transit/network";
import { carPoses } from "@/lib/transit/trainArticulation";
import { vehicleRegistry } from "@/lib/transit/vehicleRegistry";
import { delayByRoute, useTransitStore } from "@/store/useTransitStore";
import type { LiveReport, Mode } from "@/types/transit";
import { createBeaconLayer } from "./StationBeaconLayer";
import { createRainLayer } from "./WeatherParticleLayer";
import { createLandmarkLayer } from "./JogjaLandmarkLayer";

type Kind = "KRL" | "YIA" | "BUS";
const CAR_LEN: Record<Kind, number> = { KRL: 20, YIA: 20, BUS: 11 };
const CAR_SPACING_KM = 0.022;

interface Entry {
  cars: THREE.Group[];
  ring: THREE.Mesh;
}

const kindOf = (m: Mode): Kind => (m === "KRL" ? "KRL" : m === "KA_BANDARA" ? "YIA" : "BUS");

export function createVehicleLayer(map: MapLibreMap): CustomLayerInterface & { dispose(): void } {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  // HemisphereLight memberi gradasi langit (atas) & pantulan tanah hangat (bawah) yang lembut
  const hemi = new THREE.HemisphereLight(0xf1f5f9, 0xd6d3cd, 0.95);
  hemi.position.set(0, 0, 1);
  const sun = new THREE.DirectionalLight(0xfffaf0, 0.9);
  sun.position.set(-0.45, -0.65, 1.1);
  scene.add(hemi, sun);

  const beacons = createBeaconLayer();
  const rain = createRainLayer();
  const landmarks = createLandmarkLayer();
  scene.add(landmarks.group, beacons.group, rain.object);
  const forceRain = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("rain") === "1";

  const boxCache = new Map<string, THREE.BoxGeometry>();
  const matCache = new Map<string, THREE.MeshLambertMaterial>();
  const box = (w: number, l: number, h: number) => {
    const k = `${w},${l},${h}`;
    let g = boxCache.get(k);
    if (!g) boxCache.set(k, (g = new THREE.BoxGeometry(w, l, h)));
    return g;
  };
  const mat = (color: string) => {
    let m = matCache.get(color);
    if (!m) matCache.set(color, (m = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })));
    return m;
  };
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff2c8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.PlaneGeometry(5, 26);
  const ringGeo = new THREE.RingGeometry(14, 19, 40);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function makeCar(kind: Kind, color: string, head: boolean, tail: boolean) {
    const L = CAR_LEN[kind];
    const g = new THREE.Group();
    const bus = kind === "BUS";
    const W = bus ? 2.5 : 3;
    const H = bus ? 3.0 : 3.6;
    const body = new THREE.Mesh(box(W, L, H), mat(bus ? color : "#f1f5f9"));
    body.position.z = 0.6 + H / 2;
    const win = new THREE.Mesh(box(W + 0.04, L - 3, 0.9), mat("#1e293b"));
    win.position.z = 0.6 + H * 0.68;
    g.add(body, win);
    if (!bus) {
      const stripe = new THREE.Mesh(box(W + 0.05, L + 0.04, 0.55), mat(color));
      stripe.position.z = 1.35;
      const roof = new THREE.Mesh(box(W - 0.5, L - 0.4, 0.3), mat("#94a3b8"));
      roof.position.z = 0.6 + H + 0.1;
      g.add(stripe, roof);
    } else {
      const roof = new THREE.Mesh(box(W - 0.2, L - 0.4, 0.2), mat("#f8fafc"));
      roof.position.z = 0.6 + H + 0.05;
      g.add(roof);
    }
    if (head || bus) {
      const lamp = new THREE.Mesh(box(W - 0.8, 0.15, 0.5), headMat);
      lamp.position.set(0, L / 2 + 0.05, 1.5);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(0, L / 2 + 13, 0.4);
      g.add(lamp, beam);
    }
    if (tail || bus) {
      const lamp = new THREE.Mesh(box(W - 0.8, 0.15, 0.4), tailMat);
      lamp.position.set(0, -L / 2 - 0.05, 1.5);
      g.add(lamp);
    }
    g.traverse((o) => (o.frustumCulled = false));
    return g;
  }

  const pool = new Map<string, Entry>();
  let renderer: THREE.WebGLRenderer | null = null;
  let last = performance.now();
  let lastReports: LiveReport[] | null = null;
  let delays: Record<string, number> = {};
  let lastActiveCount = -1;
  let isSoftwareGL = false;
  let repaintRaf = 0;
  let repaintTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const scheduleNextFrame = (frameMs: number) => {
    if (disposed || document.hidden) return;
    if (repaintRaf) {
      cancelAnimationFrame(repaintRaf);
      repaintRaf = 0;
    }
    if (repaintTimer) {
      clearTimeout(repaintTimer);
      repaintTimer = null;
    }
    // Software WebGL (mis. SwiftShader / headless audit) atau frame berat -> beri jeda agar main thread bebas (TBT rendah)
    if (isSoftwareGL) {
      repaintTimer = setTimeout(() => {
        repaintTimer = null;
        if (!disposed && !document.hidden) map.triggerRepaint();
      }, 1000);
    } else if (frameMs > 28) {
      repaintTimer = setTimeout(() => {
        repaintTimer = null;
        if (!disposed && !document.hidden) map.triggerRepaint();
      }, Math.min(120, Math.round(frameMs * 1.5)));
    } else {
      repaintRaf = requestAnimationFrame(() => {
        repaintRaf = 0;
        if (!disposed && !document.hidden) map.triggerRepaint();
      });
    }
  };

  const onVisibility = () => {
    if (!document.hidden && !disposed) {
      last = performance.now();
      map.triggerRepaint();
    }
  };

  const L = new THREE.Matrix4();
  const S = new THREE.Vector3(METER_UNIT, -METER_UNIT, METER_UNIT);
  L.makeTranslation(ORIGIN_MERC.x, ORIGIN_MERC.y, 0).scale(S);

  const layer: CustomLayerInterface & { dispose(): void } = {
    id: "three-vehicles",
    type: "custom",
    renderingMode: "3d",

    onAdd(_m, gl) {
      try {
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? "") : "";
        isSoftwareGL = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
      } catch {
        isSoftwareGL = false;
      }
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: !isSoftwareGL });
      renderer.autoClear = false;
      document.addEventListener("visibilitychange", onVisibility);
    },

    render(_gl, matrix) {
      if (!renderer || disposed) return;
      const frameStart = performance.now();
      const nowMs = frameStart;
      const dt = Math.min(0.1, (nowMs - last) / 1000);
      last = nowMs;
      const st = useTransitStore.getState();
      if (st.reports !== lastReports) {
        lastReports = st.reports;
        delays = delayByRoute(st.reports);
      }
      const simSec = getSimSeconds();
      const look = solarLook(simSec, st.theme);
      hemi.intensity = look.ambient;
      hemi.color.setHex(look.hemiSky);
      hemi.groundColor.setHex(look.hemiGround);
      sun.intensity = look.sun;
      sun.color.setHex(look.sunColor);
      beamMat.opacity = look.night * 0.28;

      mergeAndSmooth(computeVehicles(simSec, delays), Object.values(st.pings), Date.now(), dt, vehicleRegistry);
      if (vehicleRegistry.size !== lastActiveCount) {
        lastActiveCount = vehicleRegistry.size;
        const nextCount = lastActiveCount;
        queueMicrotask(() => useTransitStore.getState().setActiveCount(nextCount));
      }

      const zoom = map.getZoom();
      const sf = Math.min(4.5, Math.max(1, Math.pow(2, 14.4 - zoom)));
      const pulse = 1 + 0.25 * Math.sin(nowMs / 280);

      for (const [id, v] of vehicleRegistry) {
        const net = NET_BY_ID.get(v.routeId);
        if (!net) continue;
        let e = pool.get(id);
        if (!e) {
          const kind = kindOf(v.mode);
          const n = kind === "BUS" ? 1 : v.cars;
          const cars: THREE.Group[] = [];
          for (let i = 0; i < n; i++) {
            const c = makeCar(kind, v.color, i === 0, i === n - 1);
            scene.add(c);
            cars.push(c);
          }
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.frustumCulled = false;
          scene.add(ring);
          e = { cars, ring };
          pool.set(id, e);
        }
        const visible = st.modeFilter === "ALL" || st.modeFilter === v.mode;
        const poses = carPoses(net, v.headKm, e.cars.length, CAR_SPACING_KM * sf, v.direction === "INBOUND");
        for (let i = 0; i < e.cars.length; i++) {
          const c = e.cars[i];
          const p = poses[i];
          const [x, y] = toLocalMeters(p.lng, p.lat);
          c.position.set(x, y, 0);
          c.rotation.z = -THREE.MathUtils.degToRad(p.bearing);
          c.scale.setScalar(sf);
          c.visible = visible;
        }
        const live = v.source === "LIVE_GPS";
        e.ring.visible = visible && live;
        if (live) {
          const [x, y] = toLocalMeters(v.lng, v.lat);
          e.ring.position.set(x, y, 0.6);
          e.ring.scale.setScalar(sf * pulse);
        }
      }
      for (const [id, e] of pool) {
        if (vehicleRegistry.has(id)) continue;
        for (const c of e.cars) scene.remove(c);
        scene.remove(e.ring);
        pool.delete(id);
      }

      landmarks.update(look.night, zoom);
      beacons.update(sf, Date.now(), st.reports, st.flashStopId);
      const w = st.weather;
      const raining = forceRain || Boolean(w?.ok && ((w.precipitation ?? 0) > 0 || (w.code ?? 0) >= 51));
      const c = map.getCenter();
      rain.update(c.lng, c.lat, sf, raining, nowMs / 1000);

      camera.projectionMatrix.fromArray(matrix as unknown as number[]).multiply(L);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.resetState();
      renderer.render(scene, camera);
      scheduleNextFrame(performance.now() - frameStart);
    },

    onRemove() {
      this.dispose();
    },

    dispose() {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (repaintRaf) cancelAnimationFrame(repaintRaf);
      if (repaintTimer) clearTimeout(repaintTimer);
      repaintRaf = 0;
      repaintTimer = null;
      for (const e of pool.values()) {
        for (const c of e.cars) scene.remove(c);
        scene.remove(e.ring);
      }
      pool.clear();
      boxCache.forEach((g) => g.dispose());
      matCache.forEach((m) => m.dispose());
      [headMat, tailMat, beamMat, ringMat].forEach((m) => m.dispose());
      beamGeo.dispose();
      ringGeo.dispose();
      beacons.dispose();
      landmarks.dispose();
      rain.dispose();
      renderer?.dispose();
      renderer = null;
    },
  };
  return layer;
}
