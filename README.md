<p align="center">
  <img src="public/images/logo_lalampah_horizontal.png" alt="Logo Lalampah" width="520" />
</p>

<h1 align="center">LALAMPAH — Web Portal, Dashboard Operasional & REST API</h1>

<p align="center">
  <strong>Layanan Lacak Mobilitas Pangangkutan Harian</strong><br/>
  Platform terpadu manajemen operasional & layanan penumpang angkutan perkotaan Kota Bandung dan Bandung Raya (<strong>Trans Metro Bandung / TMB</strong>, <strong>Trans Metro Pasundan / TMP</strong>, dan <strong>Perum DAMRI</strong>).
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?style=flat-square&logo=laravel&logoColor=white" alt="Laravel 13" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Auth-Argon2id%20%2B%20Sanctum-1EA75A?style=flat-square" alt="Argon2id + Sanctum" />
</p>

> [!NOTE]
> **Status Prototipe:** Sistem ini masih bersifat prototipe karena masih memerlukan pengembangan lanjutan serta penyesuaian teknis dan operasional agar selaras dengan kondisi terkini di lapangan (seperti integrasi perangkat keras armada/head unit, validasi data koridor dan titik halte secara langsung, serta integrasi sistem pembayaran dan kebijakan operasional mitra terkait). Jika Anda tertarik untuk pengembangan lebih lanjut, kolaborasi, atau implementasi, silakan hubungi melalui Instagram [@ikhsanoctav](https://instagram.com/ikhsanoctav).

---

## 📖 Apa itu LALAMPAH?

**LALAMPAH** (*Layanan Lacak Mobilitas Pangangkutan Harian*) — yang juga terinspirasi dari kata bahasa Sunda *"lalampah"* (perjalanan/bepergian) — adalah ekosistem platform transportasi publik cerdas (*smart mobility*) yang dirancang untuk layanan angkutan umum perkotaan Kota Bandung dan Bandung Raya, mencakup **Trans Metro Bandung (TMB)**, **Trans Metro Pasundan (TMP)**, dan **Perum DAMRI**.

Platform ini hadir untuk menjawab tantangan utama pengguna maupun pengelola transportasi publik di lapangan: mulai dari ketidakpastian posisi dan waktu kedatangan bus di halte, kemudahan transaksi non-tunai di dalam armada, hingga kebutuhan pemantauan operasional armada secara real-time oleh Dinas Perhubungan (Dishub), operator, petugas halte, dan pengemudi.

Dalam satu ekosistem terintegrasi, **LALAMPAH** menghubungkan tiga bagian utama:
- **Pusat Kendali & Portal Web (`Lalampah-Web`):** Menyediakan peta pemantauan telemetri GPS secara langsung, manajemen koridor dan titik halte berbasis GIS, dashboard khusus untuk 5 peran pengguna, serta REST API sebagai penghubung seluruh layanan.
- **Aplikasi Penumpang (`LalampahApps`):** Memudahkan warga memantau pergerakan bus terdekat di peta, mencari rute antar-halte, membayar ongkos via QRIS onboard, dan menyimpan tiket digital aktif (termasuk integrasi transit bebas biaya 2 jam).
- **Layar Kabin Bus (`LalampahUI`):** Head Unit di dalam bus yang menampilkan QRIS pembayaran dinamis, informasi halte berikutnya beserta jarak dan estimasi waktu tiba, serta pengumuman suara otomatis di kabin.

---

## 🔗 Ekosistem Lalampah

| Komponen | Peran dalam Ekosistem | Repositori |
| :--- | :--- | :--- |
| **Lalampah-Web** *(Repo ini)* | Portal publik, dashboard multi-role (5 peran), peta GIS telemetri, & REST API backend | [ikhsanoctav/Lalampah-Web](https://github.com/ikhsanoctav/Lalampah-Web) |
| **LalampahApps** | Aplikasi Android penumpang untuk tracking bus, scan QRIS onboard, & tiket digital | [ikhsanoctav/LalampahApps](https://github.com/ikhsanoctav/LalampahApps) |
| **LalampahUI** | Aplikasi Head Unit / Display Kabin Bus untuk QRIS dinamis, info halte, & pengumuman suara | [ikhsanoctav/LalampahUI](https://github.com/ikhsanoctav/LalampahUI) |

---

## ✨ Fitur Utama

- **Pemantauan Peta Telematika Real-Time (Leaflet GIS)**
  - Pergerakan posisi armada bus secara kontinu (*smooth glide*), indikator kecepatan live, status aktif/istirahat/perawatan, jalur koridor berwarna, serta titik halte & shelter interaktif.
  - Auto-polling background telemetri (`/web/telemetry/live`) tanpa reload halaman.
- **Sistem Multi-Role RBAC (5 Peran Terpadu)**
  1. **Superadmin (Dishub Kota Bandung)**: Ringkasan eksekutif kota, manajemen koridor & tarif, editor titik halte GIS (pilih langsung di peta / input koordinat tunggal / GPS), audit tiket & transaksi harian, CMS warta darurat, banner kampanye aplikasi Android, dan manajemen akun pengguna.
  2. **Operator Armada (DAMRI / TMB / TMP)**: Radar armada real-time, inventaris bus & penugasan pengemudi, masa berlaku KIR, laporan ritase & finansial, serta ekspor CSV/Excel.
  3. **Petugas Halte**: Scanner & verifikator tiket QRIS sub-detik, pencatatan penumpang khusus (tunai/lansia/pelajar), serta rekap validasi harian halte.
  4. **Pengemudi Bus (Cockpit Dinas & Head Unit)**: Kontrol status dinas (*Aktif / Pool*), pencatatan penumpang naik/turun (Tap E-Money, QRIS, Tiket Aplikasi), layar QRIS penumpang onboard, riwayat tarikan harian, dan protokol darurat **Panic SOS**.
  5. **Penumpang Komuter**: Pembelian tiket QRIS instan (berlaku flat 2 jam / integrasi transit bebas biaya), scan barcode pembayaran di dalam bus, tiket digital aktif, riwayat perjalanan, peta live posisi bus, serta info koridor & warta Dishub.
- **REST API v1 & Sinkronisasi Android / Head Unit**
  - Autentikasi email/NIP/PIN & **Google Sign-In** (`/api/v1/auth/google`) dengan token Sanctum.
  - Pembayaran onboard QRIS/Barcode (`/api/v1/tickets/pay-bus-barcode`), sinkronisasi posisi & okupansi bus, serta notifikasi real-time ke dashboard kabin & web.

---

## 📸 Tampilan Sistem (Screenshots)

### 1. Halaman Publik & Autentikasi

| Halaman Utama (Landing Page) | Halaman Login Multi-Role |
| :---: | :---: |
| ![Landing Page](docs/screenshots/landing.png) | ![Login Multi-Role](docs/screenshots/login.png) |

---

### 2. Superadmin — Dinas Perhubungan Kota Bandung (Dishub)

- **Ringkasan Eksekutif Kota** (`#overview`): KPI harian, pratinjau banner kampanye aplikasi Android, grafik kesiapan armada, metode transaksi, dan peta monitoring real-time.
- **Editor Titik Halte GIS** (`#halte`): Pengelolaan titik koordinat halte dengan pemilihan titik langsung di peta interaktif maupun input koordinat tunggal.
- **Manajemen Akun Pengguna** (`#users`): Pengelolaan akun seluruh role (Superadmin, Operator, Petugas, Pengemudi, Penumpang).

![Superadmin Overview](docs/screenshots/superadmin-overview.png)

| Editor Titik Halte GIS | Manajemen Akun Pengguna |
| :---: | :---: |
| ![Superadmin Halte GIS](docs/screenshots/superadmin-halte.png) | ![Superadmin Users](docs/screenshots/superadmin-users.png) |

---

### 3. Operator Armada (Perum DAMRI / TMB / TMP)

- **Kinerja Layanan & BTS** (`#overview`): Pemantauan unit aktif, okupansi, dan radar armada operator.
- **Inventaris Bus & Supir** (`#manajemen_bus`): Manajemen unit bus, plat nomor, penugasan supir, koridor, dan status kelaikan armada.

| Dashboard Operator DAMRI | Inventaris Bus & Supir |
| :---: | :---: |
| ![Operator Overview](docs/screenshots/operator-overview.png) | ![Operator Manajemen Bus](docs/screenshots/operator-manajemen-bus.png) |

---

### 4. Petugas Halte

- **Scanner Tiket QRIS & Validasi Halte** (`#scanner`): Verifikasi tiket digital penumpang secara cepat dan pencatatan penumpang di halte.

![Petugas Scanner](docs/screenshots/petugas-scanner.png)

---

### 5. Pengemudi Bus (Cockpit Dinas)

- **Cockpit Dinas Pengemudi** (`#driver_cockpit`): Kontrol status operasional bus, penghitungan kursi & transaksi digital real-time (E-Money, QRIS, Aplikasi), serta tombol sinyal darurat **Panic SOS**.
- **Layar QRIS Penumpang** (`#qris_display`): Tampilan QR Code pembayaran onboard untuk dipindai penumpang.

| Cockpit Dinas Pengemudi | Layar QRIS Penumpang |
| :---: | :---: |
| ![Pengemudi Cockpit](docs/screenshots/pengemudi-cockpit.png) | ![Pengemudi QRIS Display](docs/screenshots/pengemudi-qris.png) |

---

### 6. Penumpang Komuter

- **Tiket Digital Aktif** (`#tiket_aktif`): Menampilkan tiket QRIS aktif dengan masa berlaku 2 jam serta akses pembelian tiket instan.
- **Peta Live Posisi Bus** (`#peta_transit`): Pelacakan posisi bus, rute koridor, dan lokasi halte di Bandung Raya secara real-time.

| Tiket Digital Aktif | Peta Live Posisi Bus |
| :---: | :---: |
| ![Penumpang Tiket](docs/screenshots/penumpang-tiket.png) | ![Penumpang Peta Live](docs/screenshots/penumpang-peta.png) |

---

## 🛠️ Teknologi yang Digunakan

- **Backend**: PHP 8.3+, Laravel 13, Laravel Sanctum, Laravel Breeze, Ziggy
- **Frontend**: React 18, Inertia.js v2, Tailwind CSS, Vite
- **Peta & GIS**: Leaflet.js (`OpenStreetMap` & `Esri World Light Gray`)
- **Database**: PostgreSQL
- **Containerization**: Docker & Docker Compose (`lalampah-app`, `lalampah-postgres`)

---

## 🚀 Cara Menjalankan Proyek

### Menggunakan Docker (Direkomendasikan)

1. Salin file konfigurasi environment:
   ```bash
   cp .env.example .env
   ```
2. Jalankan container Docker:
   ```bash
   docker compose up -d --build
   ```
3. Jalankan migrasi & seeder database:
   ```bash
   docker exec lalampah-app php artisan migrate --seed
   ```
4. Build aset frontend:
   ```bash
   npm install
   npm run build
   ```
5. Akses aplikasi melalui browser di **`http://localhost:8000`**.

### Menjalankan Secara Lokal (Tanpa Docker)

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
npm install && npm run build
php artisan serve
```

---

## 🔑 Akun Demo Multi-Role

Kata sandi default seluruh akun demo (*seeder*): **`Lalampah123!`**

| Role | Nama / Jabatan | Email |
| :--- | :--- | :--- |
| **Superadmin** | Dishub Kota Bandung | `admin@lalampah.bandung.go.id` |
| **Operator** | Operator DAMRI Bandung | `operator@damri.co.id` |
| **Petugas Halte** | Petugas Halte Alun-Alun | `petugas.alunalun@lalampah.id` |
| **Pengemudi** | Hendra Gunawan (TMB Koridor 2) | `driver.hendra@lalampah.id` |
| **Penumpang** | Ikhsan Octa | `ikhsanocta12@gmail.com` |

---

## 📄 Lisensi

Proyek ini dikembangkan untuk sistem manajemen & layanan transportasi publik perkotaan **LALAMPAH Bandung Raya**.
