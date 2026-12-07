# CLAUDE.md — MiniJogja 3D

Panduan utama bagi AI coding assistant (Claude Code) dan developer untuk membangun **MiniJogja 3D** — *Real-Time 3D Public Transit Radar & Digital Twin* transportasi umum Yogyakarta (KRL Jogja–Solo, KA Bandara YIA, dan TransJogja), terinspirasi dari *Mini Tokyo 3D*.

## 1. Gambaran Proyek & Prinsip Utama
* **Tujuan:** Menyediakan peta 3D interaktif yang hidup (*60 FPS*) untuk memantau pergerakan armada, jadwal *countdown* stasiun/halte, kepadatan lapangan *realtime*, cuaca Yogyakarta, dan pencarian rute lintas moda tanpa wajib login.
* **Dokumen Pendamping:**
  * Baca `PRD.md` untuk kebutuhan produk, alur fitur, dan kriteria penerimaan (*acceptance criteria*).
  * Baca `UI_UX.md` untuk sistem desain, palet warna, tipografi, gaya *copywriting* santai-elegan, dan pola *layout* desktop/mobile.
  * Baca `SKILL_MINIJOGJA_3D.md` (taruh di `.claude/skills/minijogja-3d/SKILL.md`) sebelum menulis kode MapLibre 3D, Three.js `CustomLayerInterface`, interpolasi `@turf/turf`, atau Supabase Realtime.

## 2. Tech Stack Wajib
| Lapisan | Teknologi | Catatan Implementasi |
| :--- | :--- | :--- |
| Framework | Next.js (App Router) + TypeScript | Strict mode aktif; gunakan Server Components untuk data statis awal, Client Components (`"use client"`) untuk peta & HUD. |
| Styling | Tailwind CSS + Framer Motion | Utamakan *glassmorphism* ringan dan animasi spring halus; hindari *layout shift*. |
| State Management | Zustand | Pisahkan store untuk `mapState`, `transitData`, `timeControl`, dan `uiSheet`. |
| 3D Map Engine | MapLibre GL JS + OpenFreeMap | Gunakan *style* vektor OpenFreeMap (`pitch: 58`, *3D building extrusions*) agar 100% gratis tanpa API key berbayar. |
| 3D Vehicle Renderer | Three.js (`CustomLayerInterface`) | Render kereta & bus 3D dalam *WebGL context* MapLibre yang sama; gunakan geometri *procedural* (tanpa `.glb` berat). |
| Geospatial Math | `@turf/turf` | Gunakan `length`, `along`, dan `bearing` untuk posisi & sudut tiap gerbong di sepanjang `LineString`. |
| Backend & Realtime | Supabase (PostgreSQL + PostGIS + Realtime) | Aktifkan ekstensi `postgis`; nyalakan Realtime hanya pada `live_reports` dan `active_pings`. |
| Cuaca Realtime | Open-Meteo API | Koordinat default Yogyakarta: `-7.7956, 110.3695` (refresh tiap 15 menit, tanpa API key). |

## 3. Struktur Direktori Target
```text
src/
├── app/
│   ├── layout.tsx                    # Font (Plus Jakarta Sans + JetBrains Mono), PWA meta
│   ├── page.tsx                      # Entry point peta 3D full-screen + HUD
│   └── api/
│       ├── routing/route.ts          # Multi-modal Dijkstra/BFS (KRL + TransJogja + jalan kaki)
│       ├── nearby/route.ts           # RPC PostGIS halte/stasiun terdekat radius 1 km
│       ├── reports/route.ts          # POST/PATCH laporan kondisi + rate-limit
│       └── weather/route.ts          # Proxy cache Open-Meteo Yogyakarta (15 menit)
├── components/
│   ├── map/
│   │   ├── TransitMap3D.tsx          # Inisialisasi MapLibre 3D + gedung 3D + dynamic sky
│   │   ├── ThreeVehicleLayer.ts      # Three.js CustomLayerInterface (KRL, KA YIA, TransJogja)
│   │   ├── StationBeaconLayer.ts     # 3D beacon & pulse ring kepadatan stasiun/halte
│   │   └── WeatherParticleLayer.ts   # Efek hujan 3D dinamis saat cuaca hujan
│   ├── hud/
│   │   ├── TopFloatingBar.tsx        # Search bar, jam WIB live, cuaca, transit ticker
│   │   ├── ModeFilterPills.tsx       # Filter KRL / KA Bandara / TransJogja
│   │   ├── TimeControlDock.tsx       # 1x LIVE, 10x, 30x, 60x & time scrubber
│   │   └── MapActionButtons.tsx      # Toggle 3D/2D, Locate Me, Compass Reset
│   └── sheets/
│       ├── StopBoardSheet.tsx        # Papan keberangkatan live + countdown + feed laporan
│       ├── VehicleDetailCard.tsx     # Info armada + 3 mode kamera (Follow/Heli/Cab)
│       ├── RoutePlannerSheet.tsx     # Pencarian rute A -> B (Tercepat vs Termurah)
│       └── QuickReportModal.tsx      # Form 1-tap laporan & toggle Mode Penumpang Aktif
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # Browser client + Realtime channels
│   │   └── server.ts                 # Server client untuk Route Handlers
│   ├── transit/
│   │   ├── interpolator.ts           # Hitung posisi armada dari jadwal + delay offset
│   │   ├── trainArticulation.ts      # Hitung koordinat & yaw tiap gerbong multi-car
│   │   ├── liveMerger.ts             # Gabung active_pings (LIVE GPS) + estimasi jadwal
│   │   └── pathfinder.ts             # Graf transfer antar halte & stasiun Jogja
│   └── geo/
│       └── mercatorSync.ts           # Konversi LngLat ke MapLibre MercatorCoordinate
├── store/
│   └── useTransitStore.ts            # Global Zustand store
├── data/
│   └── seed/                         # GeoJSON rute & jadwal awal Jogja (OSM + KAI)
└── types/
    └── transit.ts                    # Shared TypeScript interfaces
```

## 4. Skema Database Inti (Supabase PostgreSQL + PostGIS)
Pastikan migrasi SQL di `supabase/migrations/` mencakup 6 tabel utama dan 1 fungsi RPC spasial:
* `routes`: `id`, `code` (`KRL-YK-SLO`, `KA-YIA`, `TJ-1A`, dst.), `name`, `mode` (`KRL` | `KA_BANDARA` | `TRANSJOGJA`), `color`, `fare_idr`, `path` (`geography(LineString, 4326)`).
* `stops`: `id`, `name`, `type` (`STATION` | `SHELTER`), `location` (`geography(Point, 4326)`), `is_transfer_hub`.
* `route_stops`: `route_id`, `stop_id`, `stop_sequence`, `avg_minutes_from_start`.
* `schedules`: `id`, `route_id`, `trip_code`, `departure_time`, `direction` (`OUTBOUND` | `INBOUND`).
* `live_reports` (**Realtime ON**): `id`, `stop_id`, `route_id`, `report_type` (`CROWDED` | `DELAY` | `PASSED` | `DISRUPTION` | `NORMAL`), `crowd_level` (`1..3`), `delay_minutes`, `note`, `upvotes`, `expires_at` (default `now() + 25 minutes`), `created_at`.
* `active_pings` (**Realtime ON**): `id`, `route_id`, `trip_code`, `session_hash`, `location` (`geography(Point, 4326)`), `heading`, `updated_at`.
* RPC `get_nearby_stops(user_lat, user_lng, radius_m)`: menggunakan `ST_DWithin` dan `ST_Distance` untuk mengembalikan halte/stasiun terdekat beserta jarak jalan kaki.

## 5. Aturan Coding & Standar Performa
1. **Target 60 FPS Tanpa Jank:** Jangan pernah memicu React re-render pada setiap `requestAnimationFrame` pergerakan kereta. Simpan posisi frame-by-frame di `ref` atau *mutable map* yang dibaca langsung oleh `ThreeVehicleLayer.ts`; gunakan Zustand hanya untuk UI state (armada terpilih, filter, jam, laporan).
2. **Smooth Lerping Wajib:** Saat armada berpindah dari estimasi jadwal ke `LIVE GPS` (atau menerima ping baru tiap 3–5 detik), lakukan interpolasi linear (*lerp*) pada koordinat dan *bearing* selama 800–1200 ms agar model 3D tidak melompat.
3. **Zero Blocking Auth:** Pengguna harus langsung melihat peta 3D aktif begitu halaman dibuka. Jangan tampilkan modal login di awal.
4. **Rate-Limiting & Privasi:** Laporan publik dibatasi maksimal 1 laporan per 60 detik per *fingerprint/IP hash*. *Mode Penumpang Aktif* hanya mengirim `session_hash` acak sementara (tanpa data pribadi) dan otomatis berhenti saat tab ditutup.
5. **Responsive & PWA:** Pastikan seluruh kontrol HUD bisa dijangkau ibu jari di layar HP (`< 768px`), tidak menutupi titik tengah peta 3D, dan mendukung *offline cache* untuk aset dasar.

## 6. Urutan Eksekusi Pembangunan (Phased Milestones)
1. **Phase 1 — Foundation & 3D City:** Setup Next.js, Tailwind, MapLibre GL JS + OpenFreeMap gedung 3D Jogja, Supabase PostGIS schema, dan *seed* GeoJSON KRL Jogja–Solo + KA YIA + TransJogja (1A, 2A/2B, 3A/3B).
2. **Phase 2 — 3D Procedural Fleet & Cameras:** Implementasi `ThreeVehicleLayer.ts` (KRL multi-gerbong menekuk di tikungan, bus TransJogja, *dwell time*), 3 mode kamera (`Follow`, `Helicopter`, `Cab View`), pencahayaan siang/senja/malam WIB, dan `TimeControlDock`.
3. **Phase 3 — Hybrid Realtime & Weather:** Integrasi Supabase Realtime untuk `live_reports`, *3D Beacon* kepadatan, `active_pings` (`LIVE GPS`), `StopBoardSheet` dengan *countdown* live per detik, dan efek hujan 3D dari Open-Meteo.
4. **Phase 4 — Multi-Modal Routing & Polish:** Implementasi `pathfinder.ts` (A → B Tercepat vs Termurah), *nearby stops*, PWA manifest/service worker, optimasi performa mobile, dan validasi *build* (`npm run lint && npm run build`).
