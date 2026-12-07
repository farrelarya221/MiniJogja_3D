import * as THREE from "three";
import { LANDMARKS } from "@/lib/transit/network";
import { toLocalMeters } from "@/lib/geo/mercatorSync";

/**
 * 3 Landmark Procedural 3D ringan khas Yogyakarta (sumbu +Z = atas):
 * 1. Tugu Pal Putih (Tugu Jogja)
 * 2. Bangunan Cagar Budaya Stasiun Yogyakarta (Tugu)
 * 3. Siluet Candi Prambanan (Trimurti: Siwa, Brahma, Wisnu + Wahana)
 */
export function createLandmarkLayer() {
  const rootGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const lambert = (color: number) => {
    const m = new THREE.MeshLambertMaterial({ color });
    materials.push(m);
    return m;
  };

  const whitePlaster = lambert(0xf4f1ea); // Putih gading lembut (Pal Putih)
  const creamHeritage = lambert(0xede6d8); // Krem arsitektur kolonial lembut
  const roofTerracotta = lambert(0x9e5b40); // Terakota genteng teduh (tidak mencolok)
  const darkSlate = lambert(0x4b5563);
  const andesiteStone = lambert(0x7c766e); // Batu andesit Merapi hangat
  const andesiteDark = lambert(0x5f5a54);
  const goldMat = new THREE.MeshLambertMaterial({
    color: 0xdcb464,
    emissive: 0xb8862d,
    emissiveIntensity: 0.22,
  });
  const warmGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf7dfb0,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  materials.push(goldMat, warmGlowMat);

  const boxAt = (w: number, d: number, h: number, zBase: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, d, h)), mat);
    m.position.z = zBase + h / 2;
    return m;
  };

  const cylZ = (rTop: number, rBot: number, h: number, segs: number, zBase: number, mat: THREE.Material) => {
    const g = trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, segs));
    g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.z = zBase + h / 2;
    return m;
  };

  /** 1. Tugu Pal Putih (tinggi proporsional 18m agar menonjol di persimpangan) */
  function buildTugu(): THREE.Group {
    const g = new THREE.Group();
    // Pelataran bundar & umpak bertingkat
    g.add(cylZ(7.5, 8.0, 0.5, 24, 0, andesiteDark));
    g.add(boxAt(5.6, 5.6, 1.4, 0.5, whitePlaster));
    g.add(boxAt(4.0, 4.0, 2.2, 1.9, whitePlaster));
    g.add(boxAt(4.3, 4.3, 0.35, 3.9, goldMat));
    // Tiang obelisk meruncing 4 sisi + pucuk mustaka emas
    const spire = cylZ(0.55, 1.35, 11.5, 4, 4.25, whitePlaster);
    spire.rotation.z = Math.PI / 4;
    const mustaka = cylZ(0.05, 0.75, 2.6, 8, 15.75, goldMat);
    const halo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(5.5, 9.5, 32)), warmGlowMat);
    halo.position.z = 0.55;
    g.add(spire, mustaka, halo);
    return g;
  }

  /** 2. Stasiun Yogyakarta (Tugu) — aula Art Deco + sayap kanopi peron */
  function buildStasiunTugu(): THREE.Group {
    const g = new THREE.Group();
    // Aula tengah Art Deco menghadap timur/barat sepanjang rel
    g.add(boxAt(22, 34, 9.5, 0, creamHeritage));
    g.add(boxAt(14, 16, 4.2, 9.5, whitePlaster)); // menara jam tengah
    g.add(boxAt(15, 17, 0.8, 13.7, darkSlate));
    // Kanopi lengkung memanjang di atas jalur peron (sumbu Y lokal)
    g.add(boxAt(12, 86, 0.8, 7.6, roofTerracotta));
    const ridge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 86, 6)), darkSlate);
    ridge.position.z = 8.2;
    g.add(ridge);
    // Jendela bercahaya hangat saat malam
    const win = boxAt(22.4, 12, 3.2, 2.2, goldMat);
    g.add(win);
    return g;
  }

  /** Helper satu menara candi bertingkat (Prambanan style) */
  function buildCandiTower(baseW: number, totalH: number, x: number, y: number): THREE.Group {
    const t = new THREE.Group();
    const tiers = 5;
    let z = 2.4;
    const bodyH = totalH * 0.68;
    const stepH = bodyH / tiers;
    for (let i = 0; i < tiers; i++) {
      const w = baseW * (1 - i * 0.14);
      t.add(boxAt(w, w, stepH, z, i % 2 === 0 ? andesiteStone : andesiteDark));
      z += stepH;
    }
    // Puncak ratna meruncing khas Candi Hindu Prambanan
    t.add(cylZ(0.35, baseW * 0.26, totalH - z, 8, z, andesiteDark));
    t.add(cylZ(0.08, 0.55, 2.2, 8, totalH, goldMat));
    t.position.set(x, y, 0);
    return t;
  }

  /** 3. Kompleks Candi Prambanan — Candi Siwa (47m), Brahma (33m), Wisnu (33m) + 3 Candi Wahana */
  function buildPrambanan(): THREE.Group {
    const g = new THREE.Group();
    // Pelataran pusat (Jero)
    g.add(boxAt(64, 78, 2.4, 0, andesiteDark));
    // Baris barat: Trimurti (Utara: Wisnu, Tengah: Siwa 47m, Selatan: Brahma)
    g.add(buildCandiTower(20, 47, -10, 0));
    g.add(buildCandiTower(15, 33, -10, 24));
    g.add(buildCandiTower(15, 33, -10, -24));
    // Baris timur: Candi Wahana (Nandi, Angsa, Garuda)
    g.add(buildCandiTower(11, 24, 14, 0));
    g.add(buildCandiTower(9.5, 20, 14, 24));
    g.add(buildCandiTower(9.5, 20, 14, -24));

    const glow = new THREE.Mesh(trackGeo(new THREE.RingGeometry(24, 42, 36)), warmGlowMat);
    glow.position.z = 0.6;
    g.add(glow);
    return g;
  }

  const entries: THREE.Group[] = [];
  for (const lm of LANDMARKS) {
    const mesh =
      lm.kind === "TUGU"
        ? buildTugu()
        : lm.kind === "STASIUN_TUGU"
          ? buildStasiunTugu()
          : buildPrambanan();
    const [x, y] = toLocalMeters(lm.lng, lm.lat);
    mesh.position.set(x, y, 0);
    mesh.rotation.z = -THREE.MathUtils.degToRad(lm.bearingDeg);
    mesh.traverse((o) => (o.frustumCulled = false));
    rootGroup.add(mesh);
    entries.push(mesh);
  }

  return {
    group: rootGroup,
    update(nightFactor: number, zoom: number) {
      goldMat.emissiveIntensity = 0.25 + nightFactor * 0.9;
      warmGlowMat.opacity = 0.08 + nightFactor * 0.42;
      // Sedikit diperbesar saat zoom jauh agar siluet landmark mudah dikenali dari atas
      const s = zoom >= 15 ? 1 : Math.min(2.2, Math.pow(2, (15 - zoom) * 0.45));
      for (const e of entries) e.scale.setScalar(s);
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
