---
name: minijogja-3d
description: Panduan teknis dan pola implementasi untuk membangun MiniJogja 3D — peta transit 3D realtime Yogyakarta menggunakan Next.js, MapLibre GL JS, Three.js CustomLayerInterface, Turf.js, dan Supabase PostGIS/Realtime.
---

# Skill: MiniJogja 3D Engineering Patterns

Gunakan skill ini setiap kali mengimplementasikan fitur peta 3D, animasi armada multi-gerbong, sinkronisasi Supabase Realtime, atau pencarian rute spasial pada proyek **MiniJogja 3D**.

## 1. Integrasi MapLibre GL JS + Three.js (`CustomLayerInterface`)
Jangan memisahkan canvas Three.js di atas MapLibre karena akan menyebabkan *drift* saat *zoom/pitch*. Selalu gunakan `CustomLayerInterface` milik MapLibre agar keduanya berbagi *WebGL context* dan proyeksi kamera yang sama.

### Pola Konversi Koordinat ke Mercator
```ts
import maplibregl from "maplibre-gl";
import * as THREE from "three";

export function lngLatToWorldMatrix(
  lng: number,
  lat: number,
  altitudeMeters = 0
) {
  const mercator = maplibregl.MercatorCoordinate.fromLngLat(
    [lng, lat],
    altitudeMeters
  );
  const scale = mercator.meterInMercatorCoordinateUnits();
  return {
    translateX: mercator.x,
    translateY: mercator.y,
    translateZ: mercator.z ?? 0,
    scale,
  };
}
```

### Aturan Render Loop 60 FPS
* Di dalam `render(gl, matrix)` pada `CustomLayerInterface`, set `camera.projectionMatrix = new THREE.Matrix4().fromArray(matrix)` (atau sesuaikan dengan versi MapLibre GL JS yang terpasang) lalu panggil `renderer.resetState()` sebelum `renderer.render(scene, camera)`.
* Panggil `map.triggerRepaint()` di akhir `render()` agar animasi 60 FPS terus berjalan mulus tanpa memicu re-render React.
* Simpan posisi armada di struktur *mutable* (`Map<string, VehicleRenderState>`) di luar React state.

## 2. Procedural 3D Train Multi-Gerbong (`trainArticulation.ts`)
Persis seperti *Mini Tokyo 3D*, hindari memuat file `.glb` besar. Bangun tiap gerbong sebagai `THREE.Group` ringan (`BoxGeometry` untuk bodi, atap, strip *livery*, dan *emissive mesh* untuk lampu depan/belakang).

### Cara Membuat Gerbong Menekuk Mengikuti Rel
1. Ambil geometri rute sebagai `Feature<LineString>` dan hitung panjang total dengan `turf.length(line, { units: "kilometers" })`.
2. Misalkan posisi kepala kereta berada pada jarak `headKm` dari titik awal rute, dan panjang 1 gerbong (termasuk jarak sambungan) adalah `carSpacingKm` (misal `0.022` km = 22 meter).
3. Untuk gerbong ke-`i` (`i = 0 .. totalCars - 1`):
   * Hitung jarak gerbong: `carDistKm = Math.max(0, headKm - i * carSpacingKm)`.
   * Ambil posisi: `pos = turf.along(line, carDistKm, { units: "kilometers" })`.
   * Ambil titik sedikit di depan (`carDistKm + 0.005`) untuk menghitung sudut belok: `bearing = turf.bearing(pos, nextPos)`.
   * Konversi `pos` ke Mercator dan terapkan rotasi `rotation.z = -THREE.MathUtils.degToRad(bearing)` pada gerbong ke-`i`.
4. Tambahkan *dwell time* (misal 30–45 detik untuk KRL, 15–20 detik untuk TransJogja) saat `headKm` berada tepat di titik stasiun/halte agar kereta berhenti realistis.

## 3. Hybrid Realtime Merger & Smooth Lerping (`liveMerger.ts`)
Gabungkan data jadwal resmi dan `active_pings` (GPS penumpang) dengan prioritas jelas:
* **Jika ada ping aktif** (`updated_at` < 90 detik) pada `route_id` / `trip_code`: gunakan koordinat GPS sebagai `targetLngLat` dan tandai `source: "LIVE_GPS"`.
* **Jika tidak ada ping aktif:** hitung `targetLngLat` dari jadwal resmi ditambah `delayMinutes` dari laporan `live_reports` terbaru pada koridor tersebut, dan tandai `source: "SCHEDULE"`.
* **Smooth Lerping:** Di setiap *frame* animasi, interpolasikan posisi tampil ke posisi target dengan faktor halus:
  ```ts
  currentLng += (targetLng - currentLng) * Math.min(1, deltaSec * 4.5);
  currentLat += (targetLat - currentLat) * Math.min(1, deltaSec * 4.5);
  ```

## 4. 3 Mode Kamera Tracking
Saat `selectedVehicleId` aktif di Zustand:
* **Follow View:** `map.jumpTo({ center: [lng, lat], bearing: vehicleBearing, pitch: 62, zoom: 16.5 })` (gunakan *lerp* pada `bearing` agar kamera tidak berputar terlalu tajam di tikungan).
* **Helicopter View:** Tambahkan `orbitAngle += deltaSec * 12` lalu set `bearing: orbitAngle`, `pitch: 58`, `zoom: 16.2`.
* **Cab View:** Posisikan *center* sedikit di depan kepala kereta (`headKm + 0.04`), `pitch: 78`, `zoom: 18.2`, `bearing: vehicleBearing`.
* Lepaskan mode *tracking* otomatis jika pengguna mulai menggeser peta secara manual (`map.on("dragstart", ...)`).

## 5. Pencahayaan Dinamis & Cuaca Yogyakarta
* **Solar Cycle (WIB / UTC+7):**
  * `05:30–07:00` (Subuh/Pagi): cahaya hangat lembut, langit biru pastel.
  * `07:00–16:30` (Siang): *Clean Daylight*, gedung terang, bayangan halus.
  * `16:30–18:15` (Senja Jogja): *Golden Hour* oranye-ungu hangat.
  * `18:15–05:30` (Malam): *Night Radar* gelap (`#0B1020`), garis koridor *glow*, lampu depan armada menyala terang.
* **Cuaca (Open-Meteo):** Fetch `https://api.open-meteo.com/v1/forecast?latitude=-7.7956&longitude=110.3695&current=temperature_2m,weather_code,precipitation` melalui `/api/weather` dengan cache 15 menit. Aktifkan partikel hujan ringan di Three.js ketika `precipitation > 0` atau `weather_code >= 51`.

## 6. Pola Supabase Realtime & PostGIS
* **Realtime Subscription:** Subscribe pada channel `postgres_changes` untuk `INSERT`/`UPDATE` di tabel `live_reports` dan `active_pings`. Filter laporan di klien berdasarkan `new Date(report.expires_at) > new Date()`.
* **Pembersihan Otomatis:** Jalankan interval 30 detik di klien untuk membuang laporan yang sudah melewati `expires_at` dan ping GPS yang lebih lama dari 2 menit agar memori tetap bersih.
* **Query Halte Terdekat (PostGIS):**
  ```sql
  create or replace function get_nearby_stops(user_lat double precision, user_lng double precision, radius_m integer default 1000)
  returns table (id uuid, name text, type text, distance_m double precision, lng double precision, lat double precision)
  language sql stable as $$
    select
      s.id, s.name, s.type,
      ST_Distance(s.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography) as distance_m,
      ST_X(s.location::geometry) as lng,
      ST_Y(s.location::geometry) as lat
    from stops s
    where ST_DWithin(s.location, ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography, radius_m)
    order by distance_m asc
    limit 10;
  $$;
  ```

## 7. Checklist Verifikasi Sebelum Selesai
* [ ] Gedung 3D Yogyakarta dan garis rute KRL/TransJogja muncul tanpa error WebGL di console.
* [ ] Rangkaian KRL 3D multi-gerbong bergerak halus mengikuti rel dan menekuk di tikungan.
* [ ] Mode `1x LIVE` dan `Time-Lapse` (`10x/30x/60x`) berjalan tanpa *memory leak*.
* [ ] Laporan dari satu tab langsung memperbarui warna *3D Beacon* di tab lain secara *realtime*.
* [ ] `npm run lint` dan `npm run build` lulus tanpa error TypeScript.
