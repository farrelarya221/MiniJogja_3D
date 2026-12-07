# UI/UX Design Guide — MiniJogja 3D (Santai tapi Keren)

## 1. Filosofi Visual: "Jogja Cozy-Futuristic Radar"
MiniJogja 3D harus terasa **canggih seperti radar transportasi kelas dunia**, tapi tetap **santai, hangat, dan akrab untuk masyarakat umum**—tidak kaku seperti dashboard militer atau terlalu penuh angka seperti terminal saham.

Prinsip utamanya:
* **Map First, HUD Minimalis:** 85–90% layar adalah peta 3D Yogyakarta yang hidup. Semua kontrol mengambang (*floating glass*) dengan sudut membulat lembut agar tidak memotong pemandangan gedung dan kereta 3D.
* **Santai & Jelas dalam 3 Detik:** Begitu dibuka, pengguna awam langsung paham apa yang bergerak (KRL merah, KA Bandara biru, TransJogja hangat/hijau) dan langsung bisa klik stasiun atau ketik tujuan tanpa baca panduan.
* **Halus di Mata Siang & Malam:** Transisi warna langit dan tema peta mengikuti ritme waktu Jogja—bersih dan terang saat siang, hangat keemasan saat senja (*golden hour*), dan *deep slate-indigo* yang nyaman saat malam.

## 2. Sistem Warna (Color Palette)

### Tema Permukaan (Surface & Glass)
| Token | Mode Malam (*Night Radar*) | Mode Siang (*Clean Daylight*) | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#0B1020` | `#EEF2F6` | Latar dasar peta & langit |
| `--glass-bg` | `rgba(15, 23, 42, 0.72)` | `rgba(255, 255, 255, 0.78)` | Floating bar, card, bottom sheet (`backdrop-blur-md`) |
| `--glass-border` | `rgba(255, 255, 255, 0.12)` | `rgba(15, 23, 42, 0.08)` | Garis tepi halus pada komponen mengambang |
| `--text-primary` | `#F8FAFC` | `#0F172A` | Judul stasiun, angka countdown, teks utama |
| `--text-muted` | `#94A3B8` | `#475569` | Keterangan sekunder, jarak, waktu laporan |

### Warna Moda & Identitas Jalur
| Moda / Status | Warna Utama | Efek Visual di Peta 3D |
| :--- | :--- | :--- |
| **KRL Jogja–Solo** | `#E11D48` (Crimson KAI) | Garis rel tegas + rangkaian kereta merah-putih dengan lampu sorot putih hangat |
| **KA Bandara YIA** | `#0284C7` (Sky Cobalt) | Garis rel biru cerah + rangkaian kereta biru-putih |
| **TransJogja 1A** | `#10B981` (Emerald) | Jalur koridor hijau segar + bus 3D kompak |
| **TransJogja 2A/2B** | `#F59E0B` (Warm Amber) | Jalur koridor kuning keemasan (nuansa hangat Jogja) |
| **TransJogja 3A/3B** | `#8B5CF6` (Soft Violet) | Jalur koridor ungu modern |
| **Status: Lengang** | `#22C55E` | Beacon stasiun hijau tenang |
| **Status: Ramai / Delay** | `#FACC15` | Beacon kuning hangat |
| **Status: Padat / Gangguan** | `#EF4444` | Beacon merah dengan cincin *pulse* berdenyut |
| **Badge: LIVE GPS** | `#06B6D4` (Cyan Glow) | Cincin radar cyan berdenyut di bawah armada |

## 3. Tipografi (Santai, Modern, & Presisi)
* **Heading & UI Copy:** `Plus Jakarta Sans` (Weight 500–700) — bentuk hurufnya modern, ramah, dan sangat nyaman dibaca di layar HP maupun desktop.
* **Angka, Jam, Countdown & Kode KA:** `JetBrains Mono` atau `tabular-nums` — agar angka hitung mundur (`03:12`) dan jam WIB (`17:42:08`) tidak bergoyang saat berubah tiap detik.
* **Skala Ukuran:**
  * Judul Stasiun / Armada di Sheet: `18px–20px` SemiBold
  * Angka Countdown Utama: `22px–26px` Bold (`tabular-nums`)
  * Teks Body & Laporan Warga: `13px–14px` Regular
  * Chip / Pill / Badge: `11px–12px` Medium

## 4. Layout & Komponen Utama

### Desktop Layout (`>= 1024px`)
* **Kiri Atas (Floating Search & Brand):** Logo kecil `MiniJogja 3D` + kolom pencarian membulat (*"Mau ke mana di Jogja? Cari stasiun, halte, atau tujuan..."*) + tombol **Rute A → B**.
* **Tengah Atas (Compact Live Pill):** Satu kapsul kaca tipis berisi: Jam WIB *live* · Ikon & suhu cuaca Jogja · Indikator singkat (`14 armada aktif · Lancar`).
* **Kanan Atas (Mode & Map Controls):** Pill filter moda (`Semua`, `KRL`, `KA YIA`, `TransJogja`) dan tombol vertikal ramping: `3D/2D`, `Lokasi Saya`, `Reset Utara`, `Tema`.
* **Kanan / Kiri (Floating Side Sheet — `380px`):** Muncul mulus saat stasiun, armada, atau rute diklik. Tidak menghalangi titik tengah peta 3D.
* **Bawah Tengah (Chill Time Dock):** Kapsul kecil transparan untuk tombol `LIVE`, `10x`, `30x`, `60x` + *slider* jam yang bisa di-*collapse* agar layar tetap bersih.
* **Kanan Bawah (Floating Action):** Tombol bulat/kapsul **"Lapor Kondisi"** dan **"Bagikan GPS"** dengan warna aksen yang mengundang klik tapi tidak mencolok berlebihan.

### Mobile Layout (`< 768px` — Thumb-Friendly PWA)
* **Atas:** *Search bar* mengambang penuh + 1 baris *scrollable filter pills* di bawahnya (`KRL`, `KA YIA`, `TransJogja`, `Cuaca`).
* **Tengah:** 100% area peta 3D bebas gangguan untuk *pan*, *pinch-zoom*, dan *rotate* dua jari.
* **Bawah (Draggable Bottom Sheet):**
  * Posisi *peek* (tertutup sebagian) hanya menampilkan *handle* halus + ringkasan *"Stasiun/Halte terdekat: Stasiun Tugu (450m)"* + tombol cepat **Lapor**.
  * Ditarik ke atas untuk melihat *Live Station Board*, hasil *Route Planner*, atau kartu armada lengkap dengan tombol 3 mode kamera.

## 5. Gaya Bahasa & Microcopy (Santai, Ramah, & Informatif)
Gunakan bahasa Indonesia yang kasual, hangat, dan langsung ke inti (hindari bahasa kaku seperti *"Sistem sedang melakukan kalkulasi"*):
* **Placeholder Pencarian:** `"Cari Stasiun Tugu, UGM, Malioboro, atau koridor..."`
* **Status Lancar:** `"Stasiun lagi lengang, aman buat santai."`
* **Status Padat:** `"Lumayan padat nih—siap-siap antre ya."`
* **Tombol Mode Penumpang Aktif:** `"Lagi di KRL/Trans? Bantu hidupkan radar LIVE"`
* **Badge Sumber Data:**
  * GPS asli: `"LIVE GPS · dari penumpang di dalam"`
  * Jadwal: `"Estimasi Jadwal · sinkron otomatis"`
* **Empty State Laporan:** `"Belum ada laporan 25 menit terakhir. Kalau lagi di sini, kabari yang lain yuk!"`

## 6. Micro-Interactions & Motion Guidelines
* **Transisi Sheet & Card:** Gunakan kurva *spring* lembut (`stiffness: 320, damping: 28`) agar panel terasa ringan seperti aplikasi iOS/Maps modern.
* **Klik Armada 3D:** Kamera melakukan `flyTo` mulus (durasi `1.2s`) dengan *easing* halus, bukan perpindahan mendadak.
* **Feedback Laporan 1-Tap:** Setelah klik *"Padat"* atau *"Baru Lewat"*, muncul *toast* singkat di atas (*"Makasih! Info kamu udah tampil di peta"*) dan cincin di halte tersebut langsung berkedip sekali sebagai konfirmasi visual.
* **Aksesibilitas & Kontras:** Pastikan seluruh teks di atas *glassmorphism* memenuhi kontras minimal WCAG AA (`>= 4.5:1`) baik di mode siang maupun malam.
