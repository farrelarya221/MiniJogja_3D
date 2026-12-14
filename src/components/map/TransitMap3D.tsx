"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, { type Map as MapLibreMap, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { setMapInstance } from "@/lib/geo/mapRef";
import { getSimSeconds } from "@/lib/time/timeEngine";
import { solarLook, type SolarLook } from "@/lib/time/solar";
import { LANDMARKS, NETS, NET_BY_ID, ROUTES, STOPS } from "@/lib/transit/network";
import { CCTV_POINTS } from "@/data/seed/cctv";
import { carPoses, pointAtKm } from "@/lib/transit/trainArticulation";
import { vehicleRegistry } from "@/lib/transit/vehicleRegistry";
import { useTransitStore } from "@/store/useTransitStore";
import { createVehicleLayer } from "./ThreeVehicleLayer";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const CENTER: [number, number] = [110.3658, -7.7903]; // Koridor Stasiun Tugu – Malioboro

/** Tinggi gedung realistis: pakai tinggi asli OSM bila ada, atau variasi organik 5.2–10.2m untuk rumah 1–2 lantai. */
const BUILDING_HEIGHT_EXPR: maplibregl.ExpressionSpecification = [
  "coalesce",
  ["get", "render_height"],
  ["get", "height"],
  ["+", 5.2, ["%", ["abs", ["to-number", ["id"], 4]], 6]],
];

function buildingColorExpr([low, mid, high]: [string, string, string]): maplibregl.ExpressionSpecification {
  return ["interpolate", ["linear"], BUILDING_HEIGHT_EXPR, 5, low, 15, mid, 34, high];
}

type FC = GeoJSON.FeatureCollection;
const EMPTY: FC = { type: "FeatureCollection", features: [] };

function angleDiff(from: number, to: number) {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export default function TransitMap3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const readyRef = useRef(false);
  const first3DRef = useRef(true);
  const [look, setLook] = useState<SolarLook | null>(null);
  const modeFilter = useTransitStore((s) => s.modeFilter);
  const is3D = useTransitStore((s) => s.is3D);
  const routeResult = useTransitStore((s) => s.routeResult);
  const userLocation = useTransitStore((s) => s.userLocation);
  const theme = useTransitStore((s) => s.theme);

  // ---- init peta ----
  useEffect(() => {
    if (!containerRef.current) return;
    const mobile = window.innerWidth < 768;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: CENTER,
      zoom: 15.3,
      pitch: 58,
      bearing: -18,
      maxPitch: 85,
      pixelRatio: Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2),
      antialias: !mobile,
      attributionControl: { compact: true },
    });
    requestAnimationFrame(() => map.resize());
    mapRef.current = map;
    setMapInstance(map);
    const store = useTransitStore;
    let raf = 0;
    let orbit = 0;
    let lastT = performance.now();
    let disposed = false;
    let vehicleLayer: ReturnType<typeof createVehicleLayer> | null = null;

    map.on("error", (ev) => {
      if (ev.error?.name === "AbortError") return;
    });

    map.on("load", () => {
      if (disposed) return;
      const style = map.getStyle();
      const layers = style.layers ?? [];
      const labelFont =
        layers.find(
          (l): l is maplibregl.SymbolLayerSpecification =>
            l.type === "symbol" && Boolean(l.layout?.["text-font"]),
        )?.layout?.["text-font"] ?? ["Noto Sans Regular"];

      const extrusions = layers.filter((l) => l.type === "fill-extrusion");
      // 3D gedung realistis: variasi tinggi alami + vertical ambient-occlusion gradient
      if (extrusions.length > 0) {
        for (const l of extrusions) {
          map.setLayerZoomRange(l.id, 13.5, 24);
          map.setPaintProperty(l.id, "fill-extrusion-height", BUILDING_HEIGHT_EXPR);
          map.setPaintProperty(l.id, "fill-extrusion-vertical-gradient", true);
          map.setPaintProperty(l.id, "fill-extrusion-opacity", 0.92);
        }
      } else if (style.sources?.openmaptiles) {
        map.addLayer({
          id: "buildings-3d",
          type: "fill-extrusion",
          source: "openmaptiles",
          "source-layer": "building",
          minzoom: 13.5,
          paint: {
            "fill-extrusion-color": "#e5e2db",
            "fill-extrusion-height": BUILDING_HEIGHT_EXPR,
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-vertical-gradient": true,
            "fill-extrusion-opacity": 0.92,
          },
        });
      }

      const beforeBuildingOrSymbol = map
        .getStyle()
        .layers?.find((l) => l.type === "fill-extrusion" || l.type === "symbol")?.id;

      map.addLayer(
        {
          id: "night-dim",
          type: "background",
          paint: { "background-color": "#0b1020", "background-opacity": 0 },
        },
        beforeBuildingOrSymbol,
      );

      const routeFc: FC = {
        type: "FeatureCollection",
        features: NETS.map((n) => ({
          type: "Feature",
          properties: { id: n.route.id, color: n.route.color, mode: n.route.mode },
          geometry: { type: "LineString", coordinates: n.route.shape },
        })),
      };
      map.addSource("routes", { type: "geojson", data: routeFc });
      map.addLayer({
        id: "routes-glow",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "color"], "line-width": 9, "line-blur": 6, "line-opacity": 0.4 },
      });
      map.addLayer({
        id: "routes-line",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "color"], "line-width": 3.2, "line-opacity": 0.95 },
      });

      const stopFc: FC = {
        type: "FeatureCollection",
        features: STOPS.map((s) => ({
          type: "Feature",
          properties: {
            id: s.id,
            name: s.name,
            modes: ROUTES.filter((r) => r.stopIds.includes(s.id)).map((r) => r.mode).join(","),
            station: s.type === "STATION" ? 1 : 0,
          },
          geometry: { type: "Point", coordinates: [s.lng, s.lat] },
        })),
      };
      map.addSource("stops", { type: "geojson", data: stopFc });
      map.addLayer({
        id: "stops-circle",
        type: "circle",
        source: "stops",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 16, ["case", ["==", ["get", "station"], 1], 8, 6]],
          "circle-color": "#ffffff",
          "circle-stroke-color": "#0f172a",
          "circle-stroke-width": 2,
        },
      });
      map.addLayer({
        id: "stops-label",
        type: "symbol",
        source: "stops",
        minzoom: 14.2,
        layout: {
          "text-field": ["get", "name"],
          "text-font": labelFont,
          "text-size": 11,
          "text-offset": [0, 1.1],
          "text-anchor": "top",
        },
        paint: { "text-color": "#e2e8f0", "text-halo-color": "#0f172a", "text-halo-width": 1.4 },
      });

      const landmarkFc: FC = {
        type: "FeatureCollection",
        features: LANDMARKS.map((lm) => ({
          type: "Feature",
          properties: { id: lm.id, name: `★ ${lm.name}` },
          geometry: { type: "Point", coordinates: [lm.lng, lm.lat] },
        })),
      };
      map.addSource("landmarks", { type: "geojson", data: landmarkFc });
      map.addLayer({
        id: "landmarks-label",
        type: "symbol",
        source: "landmarks",
        minzoom: 13,
        layout: {
          "text-field": ["get", "name"],
          "text-font": labelFont,
          "text-size": 11.5,
          "text-offset": [0, -1.6],
          "text-anchor": "bottom",
        },
        paint: { "text-color": "#fbbf24", "text-halo-color": "#0f172a", "text-halo-width": 1.6 },
      });

      map.addSource("cctv", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: CCTV_POINTS.map((c) => ({
            type: "Feature",
            properties: { id: c.id, name: c.name, live: c.youtubeVideoId ? 1 : 0 },
            geometry: { type: "Point", coordinates: [c.lng, c.lat] },
          })),
        },
      });
      map.addLayer({
        id: "cctv-circle",
        type: "circle",
        source: "cctv",
        minzoom: 9.5,
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 4.5, 16, 8],
          "circle-color": ["case", ["==", ["get", "live"], 1], "#EF4444", "#F97316"],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
          "circle-opacity": 0.95,
        },
      });
      map.addLayer({
        id: "cctv-label",
        type: "symbol",
        source: "cctv",
        minzoom: 15,
        layout: {
          "text-field": ["concat", "CCTV · ", ["get", "name"]],
          "text-font": labelFont,
          "text-size": 10.5,
          "text-offset": [0, 1.2],
          "text-anchor": "top",
        },
        paint: { "text-color": "#fdba74", "text-halo-color": "#0f172a", "text-halo-width": 1.4 },
      });
      const cctvVis = store.getState().showCctv ? "visible" : "none";
      map.setLayoutProperty("cctv-circle", "visibility", cctvVis);
      map.setLayoutProperty("cctv-label", "visibility", cctvVis);

      map.addSource("route-highlight", { type: "geojson", data: EMPTY });
      map.addLayer({
        id: "route-highlight-casing",
        type: "line",
        source: "route-highlight",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ffffff", "line-width": 10, "line-opacity": 0.9 },
      });
      map.addLayer({
        id: "route-highlight",
        type: "line",
        source: "route-highlight",
        filter: ["==", ["get", "walk"], 0],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "color"], "line-width": 6 },
      });
      map.addLayer({
        id: "route-highlight-walk",
        type: "line",
        source: "route-highlight",
        filter: ["==", ["get", "walk"], 1],
        paint: { "line-color": "#0f172a", "line-width": 4, "line-dasharray": [1, 1.6] },
      });

      map.addSource("user-loc", { type: "geojson", data: EMPTY });
      map.addLayer({
        id: "user-loc",
        type: "circle",
        source: "user-loc",
        paint: {
          "circle-radius": 8,
          "circle-color": "#06b6d4",
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 3,
        },
      });

      vehicleLayer = createVehicleLayer(map);
      map.addLayer(vehicleLayer);
      readyRef.current = true;
      applyLook(true);
      applyFilter(store.getState().modeFilter);
    });

    // ---- pencahayaan dinamis, arah bayangan matahari & kabut horizon ----
    let lastLookKey = "";
    const applyLook = (forceUpdate = false) => {
      const s = store.getState();
      const sim = getSimSeconds();
      const lk = solarLook(sim, s.theme);
      // Perbarui tiap perubahan fase atau tiap ~15 menit waktu simulasi untuk pergeseran sudut matahari
      const sunBucket = Math.floor(sim / 900);
      const key = `${lk.phase}:${s.theme}:${sunBucket}`;
      if (!forceUpdate && key === lastLookKey) return;
      lastLookKey = key;
      setLook(lk);
      document.documentElement.dataset.theme = lk.isDay ? "day" : "night";
      if (!readyRef.current) return;
      map.setSky(lk.skySpec);
      map.setLight({
        anchor: "map",
        color: lk.lightColor,
        intensity: lk.lightIntensity,
        position: lk.lightPos,
      });
      map.setPaintProperty("night-dim", "background-color", lk.dimColor);
      map.setPaintProperty("night-dim", "background-opacity", lk.dimOpacity);
      const colorExpr = buildingColorExpr(lk.buildingPalette);
      for (const l of map.getStyle().layers ?? []) {
        if (l.type === "fill-extrusion") {
          map.setPaintProperty(l.id, "fill-extrusion-color", colorExpr);
          map.setPaintProperty(l.id, "fill-extrusion-opacity", lk.buildingOpacity);
        }
      }
    };
    const lightTimer = setInterval(() => applyLook(false), 1000);
    const unsubTheme = store.subscribe((s, p) => {
      if (s.theme !== p.theme) applyLook(true);
      if (s.showCctv !== p.showCctv && readyRef.current) {
        const v = s.showCctv ? "visible" : "none";
        map.setLayoutProperty("cctv-circle", "visibility", v);
        map.setLayoutProperty("cctv-label", "visibility", v);
      }
      if (s.cameraMode !== p.cameraMode) syncCamLoop(s.cameraMode !== "none");
    });

    const applyFilter = (m: string) => {
      if (!readyRef.current) return;
      const f = m === "ALL" ? null : (["==", ["get", "mode"], m] as maplibregl.FilterSpecification);
      const sf = m === "ALL" ? null : (["in", m, ["get", "modes"]] as maplibregl.FilterSpecification);
      map.setFilter("routes-glow", f);
      map.setFilter("routes-line", f);
      map.setFilter("stops-circle", sf);
      map.setFilter("stops-label", sf);
    };

    // ---- interaksi klik/tap: landmark > halte > armada (radius sentuh lebih lega di layar HP) ----
    map.on("click", (e) => {
      const touch = window.innerWidth < 768;
      const pad = touch ? 16 : 10;
      const bbox: [maplibregl.PointLike, maplibregl.PointLike] = [
        [e.point.x - pad, e.point.y - pad],
        [e.point.x + pad, e.point.y + pad],
      ];
      const lmHit = map.queryRenderedFeatures(bbox, { layers: ["landmarks-label"] })[0];
      if (lmHit?.properties?.id) {
        const lm = LANDMARKS.find((x) => x.id === String(lmHit.properties.id));
        if (lm) {
          map.flyTo({ center: [lm.lng, lm.lat], zoom: 17, pitch: 64, duration: 1400 });
          store.getState().showToast(`${lm.name} · ${lm.subtitle}`);
          return;
        }
      }
      const cctvHit = store.getState().showCctv
        ? map.queryRenderedFeatures(bbox, { layers: ["cctv-circle"] })[0]
        : undefined;
      if (cctvHit?.properties?.id) {
        store.getState().openCctv(String(cctvHit.properties.id));
        map.flyTo({
          center: (cctvHit.geometry as GeoJSON.Point).coordinates as [number, number],
          zoom: Math.max(map.getZoom(), 16.5),
          duration: 1200,
        });
        return;
      }
      const hit = map.queryRenderedFeatures(bbox, { layers: ["stops-circle"] })[0];
      if (hit?.properties?.id) {
        store.getState().openStop(String(hit.properties.id));
        map.flyTo({ center: (hit.geometry as GeoJSON.Point).coordinates as [number, number], zoom: Math.max(map.getZoom(), 15.5), duration: 1200 });
        return;
      }
      let best: string | null = null;
      let bestD = touch ? 42 : 30;
      const filter = store.getState().modeFilter;
      const zoom = map.getZoom();
      const sf = Math.min(4.5, Math.max(1, Math.pow(2, 14.4 - zoom)));
      for (const [id, v] of vehicleRegistry) {
        if (filter !== "ALL" && filter !== v.mode) continue;
        const net = NET_BY_ID.get(v.routeId);
        const pts =
          net && v.cars > 1
            ? carPoses(net, v.headKm, v.cars, 0.022 * sf, v.direction === "INBOUND")
            : [{ lng: v.lng, lat: v.lat }];
        for (const pt of pts) {
          const p = map.project([pt.lng, pt.lat]);
          const d = Math.hypot(p.x - e.point.x, p.y - e.point.y);
          if (d < bestD) {
            bestD = d;
            best = id;
          }
        }
      }
      if (best) {
        const v = vehicleRegistry.get(best)!;
        store.getState().openVehicle(best);
        map.flyTo({ center: [v.lng, v.lat], zoom: Math.max(map.getZoom(), 16), pitch: 60, duration: 1200, essential: true });
      } else {
        const sh = store.getState().sheet;
        if (sh === "stop" || sh === "vehicle" || sh === "cctv") store.getState().closeSheet();
      }
    });
    map.on("mouseenter", "stops-circle", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "stops-circle", () => (map.getCanvas().style.cursor = ""));
    map.on("mouseenter", "cctv-circle", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "cctv-circle", () => (map.getCanvas().style.cursor = ""));

    const stopTracking = () => {
      if (store.getState().cameraMode !== "none") store.getState().setCameraMode("none");
    };
    map.on("dragstart", stopTracking);
    map.on("rotatestart", stopTracking);
    map.on("pitchstart", stopTracking);

    // ---- loop kamera tracking: HANYA aktif saat Follow / Heli / Cab dipilih ----
    const camLoop = () => {
      const s = store.getState();
      if (s.cameraMode === "none" || !s.selectedVehicleId) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(camLoop);
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const v = vehicleRegistry.get(s.selectedVehicleId);
      const net = v && NET_BY_ID.get(v.routeId);
      if (!v || !net) return;
      let center: [number, number] = [v.lng, v.lat];
      let bearing = v.bearing;
      let pitch = 62;
      let zoom = 16.5;
      if (s.cameraMode === "heli") {
        orbit = (orbit + dt * 12) % 360;
        bearing = orbit;
        pitch = 58;
        zoom = 16.2;
      } else if (s.cameraMode === "cab") {
        center = pointAtKm(net, v.headKm + (v.direction === "INBOUND" ? -0.04 : 0.04));
        pitch = 78;
        zoom = 18.2;
      }
      const c = map.getCenter();
      const k = Math.min(1, dt * 6);
      map.jumpTo({
        center: [c.lng + (center[0] - c.lng) * k, c.lat + (center[1] - c.lat) * k],
        bearing: map.getBearing() + angleDiff(map.getBearing(), bearing) * Math.min(1, dt * 3),
        pitch: map.getPitch() + (pitch - map.getPitch()) * Math.min(1, dt * 3),
        zoom: map.getZoom() + (zoom - map.getZoom()) * Math.min(1, dt * 3),
      });
    };
    const syncCamLoop = (active: boolean) => {
      if (active && !raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(camLoop);
      } else if (!active && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearInterval(lightTimer);
      unsubTheme();
      readyRef.current = false;
      vehicleLayer?.dispose();
      setMapInstance(null);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ---- filter moda ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const f = modeFilter === "ALL" ? null : (["==", ["get", "mode"], modeFilter] as maplibregl.FilterSpecification);
    const sf = modeFilter === "ALL" ? null : (["in", modeFilter, ["get", "modes"]] as maplibregl.FilterSpecification);
    map.setFilter("routes-glow", f);
    map.setFilter("routes-line", f);
    map.setFilter("stops-circle", sf);
    map.setFilter("stops-label", sf);
  }, [modeFilter]);

  // ---- toggle 3D/2D ----
  useEffect(() => {
    if (first3DRef.current) {
      first3DRef.current = false;
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: is3D ? 58 : 0, bearing: is3D ? map.getBearing() : 0, duration: 800 });
    if (!readyRef.current) return;
    for (const l of map.getStyle().layers ?? []) {
      if (l.type === "fill-extrusion") map.setLayoutProperty(l.id, "visibility", is3D ? "visible" : "none");
    }
  }, [is3D]);

  // ---- highlight rute A -> B ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const src = map.getSource("route-highlight") as GeoJSONSource | undefined;
    if (!src) return;
    if (!routeResult) {
      src.setData(EMPTY);
      return;
    }
    src.setData({
      type: "FeatureCollection",
      features: routeResult.legs.map((l) => ({
        type: "Feature",
        properties: { color: l.color ?? "#0f172a", walk: l.type === "WALK" ? 1 : 0 },
        geometry: { type: "LineString", coordinates: l.geometry },
      })),
    });
    const b = new maplibregl.LngLatBounds();
    routeResult.legs.forEach((l) => l.geometry.forEach((p) => b.extend(p as [number, number])));
    map.fitBounds(b, { padding: { top: 120, bottom: 160, left: 60, right: 60 }, duration: 1200, maxZoom: 15 });
  }, [routeResult]);

  // ---- lokasi pengguna ----
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const src = map.getSource("user-loc") as GeoJSONSource | undefined;
    src?.setData(
      userLocation
        ? { type: "FeatureCollection", features: [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [userLocation.lng, userLocation.lat] } }] }
        : EMPTY,
    );
  }, [userLocation]);

  return (
    <div className="absolute inset-0" style={{ background: look?.sky ?? "#0b1020" }} data-theme-pref={theme}>
      <div
        ref={containerRef}
        className="map-canvas-host"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
    </div>
  );
}
