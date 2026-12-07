# PRD — MiniJogja 3D (Real-Time 3D Public Transit Radar Yogyakarta)

## 1. Latar Belakang & Tujuan Produk
Pengguna transportasi umum di Yogyakarta—mahasiswa rantau, komuter Jogja–Solo, pekerja harian, hingga wisatawan—sering menghadapi tiga masalah utama: sulit membayangkan posisi kereta/bus secara nyata, tidak tahu apakah stasiun atau halte sedang padat/terlambat, dan bingung menggabungkan rute lintas moda antara **KRL**, **KA Bandara YIA**, dan **TransJogja**.

**MiniJogja 3D** hadir sebagai platform web publik berbentuk **peta 3D realtime interaktif** (terinspirasi dari *Mini Tokyo 3D*). Produk ini menggabungkan visualisasi 3D kota Yogyakarta yang memukau dengan data jadwal resmi dan laporan lapangan *crowdsourced* dari penumpang, sehingga siapa saja bisa langsung memantau kondisi transportasi Jogja dalam satu tampilan tanpa perlu login.

## 2. Target Pengguna
| Segmen | Kebutuhan Utama | Skenario Penggunaan |
| :--- | :--- | :--- |
| Komuter Harian (Jogja–Solo & Dalam Kota) | Tahu KRL/TransJogja berikutnya datang berapa menit lagi dan apakah sedang padat atau terlambat. | Membuka web di HP 10 menit sebelum berangkat ke Stasiun Tugu/Lempuyangan atau halte TransJogja. |
| Mahasiswa Baru & Wisatawan | Cari rute paling mudah, cepat, atau murah dari lokasi saat ini ke Malioboro, UGM, Prambanan, atau Bandara YIA. | Memakai *Route Planner* A → B dan melihat jalur menyala langsung di peta 3D. |
| Penggemar Transportasi & Publik Umum | Menikmati simulasi 3D pergerakan transportasi kota Jogja, mengikuti kamera kereta, dan melihat *time-lapse* kesibukan kota. | Membuka di desktop/HP, mengklik KRL untuk mode *Follow/Cab View*, lalu membagikan tangkapan layar ke media sosial. |

## 3. Ruang Lingkup Moda (MVP v1.0)
1. **KRL Commuter Line Jogja–Solo:** Stasiun Yogyakarta (Tugu), Lempuyangan, Maguwo, Brambanan, Srowot, Klaten, Ceper, Delanggu, Gawok, Purwosari, Solo Balapan, Solo Jebres, Palur.
2. **KA Bandara YIA (Reguler & Xpress):** Stasiun Yogyakarta (Tugu) – Wates – Bandara YIA.
3. **TransJogja (Koridor Prioritas MVP):** Koridor **1A**, **2A/2B**, dan **3A/3B** mencakup titik kunci (Malioboro, UGM, Condongcatur, Giwangan, Jombor, Bandara Adisutjipto, Prambanan).
4. **Fase v1.1 (Opsional):** Radar pesawat lepas landas/mendarat di Bandara YIA via data publik OpenSky Network.

## 4. Fitur Utama & Spesifikasi Fungsional

### 4.1 Peta Kota 3D & Animasi Armada (60 FPS)
* **Peta 3D Yogyakarta:** Gedung-gedung 3D vektor dari OpenFreeMap dengan kamera miring (`pitch: 55°–60°`), rotasi 360°, *zoom* mulus, dan tombol toggle cepat **3D ↔ 2D**.
* **Rangkaian KRL & KA Bandara 3D:** Model 3D *procedural* multi-gerbong yang bergerak mulus di atas rel, menekuk realistis saat melewati tikungan, dan berhenti sesuai *dwell time* di tiap stasiun.
* **Bus TransJogja 3D:** Model bus 3D *low-poly* bergerak di atas rute jalan raya, berotasi sesuai arah belok (*bearing*), dan berhenti sejenak di tiap halte.
* **3 Mode Tracking Kamera:** Saat armada diklik, pengguna dapat memilih:
  * **Follow View:** Kamera mengikuti armada dari belakang pada sudut 3D.
  * **Helicopter View:** Kamera mengorbit 360° mengelilingi armada yang sedang melaju.
  * **Cab View:** Kamera sudut pandang depan menyusuri rel/jalan di antara gedung 3D Jogja.
* **Pencahayaan Dinamis & Cuaca Live:** Langit, bayangan gedung, dan lampu armada berubah otomatis mengikuti jam WIB (subuh, siang, senja, malam). Jika Open-Meteo melaporkan hujan di Jogja, partikel hujan 3D aktif di atas peta.
* **Kontrol Waktu (*Live* & *Time-Lapse*):** Default `1x LIVE` (WIB). Pengguna dapat menggeser *time scrubber* (05:00–23:00) atau mempercepat simulasi (`10x`, `30x`, `60x`) untuk melihat ritme lalu lintas harian.

### 4.2 Sistem Data 100% Realtime (*Hybrid Realtime Engine*)
Karena API GPS resmi operator bersifat tertutup, keakuratan *realtime* dijaga melalui 3 lapis yang bekerja otomatis:
* **Lapis 1 — Interpolasi Jadwal Resmi:** Menghitung posisi armada di atas jalur GeoJSON berdasarkan jadwal resmi dan rata-rata durasi antar stasiun/halte. Jika ada laporan keterlambatan di koridor terkait, posisi otomatis menyesuaikan (*delay offset*).
* **Lapis 2 — *Crowdsourced Live Reports* (Supabase Realtime):**
  * Penumpang mengirim laporan 1 ketukan: *Lengang*, *Ramai*, *Padat*, *Terlambat (+5/+10/+15 menit)*, *Baru Lewat*, atau *Gangguan/Hujan*.
  * Seluruh klien menerima pembaruan *realtime* tanpa *refresh*.
  * Warna **3D Beacon & Pulse Ring** di stasiun/halte otomatis berubah: **Hijau** (lancar), **Kuning** (ramai/terlambat ringan), **Merah berdenyut** (padat/gangguan).
  * Laporan otomatis kedaluwarsa dalam 25 menit; pengguna lain dapat menekan **"Masih Terjadi"** atau **"Sudah Lancar"**.
* **Lapis 3 — Mode Penumpang Aktif (*Optional Live GPS*):**
  * Pengguna yang sedang berada di dalam KRL/TransJogja dapat mengaktifkan berbagi lokasi anonim.
  * Koordinat GPS dikirim tiap 3–5 detik, menggantikan posisi estimasi dengan transisi *smooth lerping*, dan armada ditandai cincin radar + lencana **`LIVE GPS`**.

### 4.3 Live Station/Halte Board & Info Armada
* **Klik Stasiun/Halte:** Membuka *bottom sheet / side panel* berisi daftar keberangkatan berikutnya dengan **countdown detik/menit secara realtime**, status kepadatan saat ini, koridor yang melintas, dan linimasa laporan penumpang 30 menit terakhir.
* **Klik Armada 3D:** Membuka kartu ringkas berisi nomor KA/koridor, tujuan akhir, stasiun/halte berikutnya, ETA, status sumber data (`LIVE GPS` vs `ESTIMASI JADWAL`), dan tombol mode kamera.

### 4.4 Smart Multi-Modal Route Planner (A → B)
* Pengguna memilih titik asal (atau pakai GPS *"Lokasi Saya"*) dan tujuan akhir.
* Sistem menghitung kombinasi rute terbaik lintas **jalan kaki + KRL + TransJogja** menggunakan graf transfer antar halte/stasiun.
* Menampilkan perbandingan **Tercepat** vs **Termurah** (estimasi durasi total, jumlah transit, total tarif Rupiah) sekaligus menyalakan jalur terpilih di peta 3D.

### 4.5 Keandalan, Privasi & Aksesibilitas Publik
* **Zero-Friction Access:** Semua fitur inti (peta 3D, jadwal, routing, laporan cepat) dapat langsung dipakai tanpa membuat akun.
* **Anti-Spam:** *Rate-limiting* laporan publik (maksimal 1 laporan per 60 detik per perangkat) dan validasi jarak opsional.
* **PWA Mobile-First:** Dapat di-*install* ke layar utama ponsel, hemat kuota, dan cepat dimuat di jaringan 4G.

## 5. Kriteria Keberhasilan (Acceptance Criteria MVP)
* Peta 3D Jogja beserta gedung 3D dan minimal 1 jalur KRL + 1 jalur KA Bandara + 3 koridor TransJogja tampil penuh dengan *frame rate* stabil di desktop dan HP modern.
* Rangkaian KRL 3D multi-gerbong bergerak halus mengikuti rel dan berhenti di stasiun sesuai jadwal WIB.
* Laporan kepadatan yang dikirim dari satu browser langsung muncul dan mengubah warna *3D Beacon* di browser lain dalam `< 2 detik`.
* Fitur pencarian rute A → B mengembalikan hasil lintas moda yang akurat beserta estimasi tarif dalam `< 500 ms`.
* Aplikasi lolos `npm run build` tanpa *error* TypeScript dan dapat diakses secara publik lewat URL *live demo*.
