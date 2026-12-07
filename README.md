# MiniJogja 3D

Radar transit 3D realtime Yogyakarta (KRL Jogja–Solo, KA Bandara YIA, TransJogja). Dokumen: [PRD](PRD.md) · [UI/UX](UI_UX.md) · [CLAUDE.md](CLAUDE.md).

## Menjalankan
```bash
npm install
npm run dev      # http://localhost:3000
npm run lint && npm run build
```
Tambahkan `?rain=1` ke URL untuk demo efek hujan.

## Supabase (opsional)
Tanpa Supabase, laporan & ping tetap sinkron antar-tab lewat `BroadcastChannel` (mode demo).
1. Buat proyek Supabase, jalankan `supabase/migrations/0001_init.sql` lalu `supabase/seed.sql`.
2. Salin `.env.example` → `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Regenerasi seed bila data berubah: `node scripts/gen-seed-sql.mjs`.

## Catatan data
Geometri jalur rel KRL Jogja–Solo & KA Bandara YIA serta koordinat stasiun diekstrak dari OpenStreetMap (`railway=rail`), jalur TransJogja mengikuti jaringan jalan raya OpenStreetMap/OSRM, dan jam keberangkatan KRL/KA Bandara mengacu pada jadwal GAPEKA KAI.
