# PRODUCT REQUIREMENT DOCUMENT (PRD) — ENTERPRISE EDITION
## Sistem Manajemen & Layanan Mobilitas Transit Terpadu Kota Bandung
# "LALAMPAH" *(Layanan Lacak Mobilitas Pangangkutan Harian)*

---

## DAFTAR ISI
1. [INFORMASI DOKUMEN & KONTROL REVISI](#1-informasi-dokumen--kontrol-revisi)
2. [EXECUTIVE SUMMARY, VISI PRODUK & ANALISIS STRATEGIS](#2-executive-summary-visi-produk--analisis-strategis)
3. [MATRIKS PERAN PENGGUNA & HAK AKSES (RBAC MATRIX)](#3-matriks-peran-pengguna--hak-akses-rbac-matrix)
4. [ARSITEKTUR SISTEM & TOPOLOGI TEKNOLOGI](#4-arsitektur-sistem--topologi-teknologi)
5. [KAMUS DATA & SPESIFIKASI DATABASE (DATA DICTIONARY)](#5-kamus-data--spesifikasi-database-data-dictionary)
6. [ALUR PENGGUNAAN & SPESIFIKASI USE CASE (WORKFLOWS)](#6-alur-penggunaan--spesifikasi-use-case-workflows)
7. [DESAIN BRIEF, BRAND GUIDELINE & DESIGN SYSTEM](#7-desain-brief-brand-guideline--design-system)
8. [STANDAR KEAMANAN SIBER, ENKRIPSI & ANTI-FRAUD](#8-standar-keamanan-siber-enkripsi--anti-fraud)
9. [KATALOG KEBUTUHAN FITUR FUNGSIONAL (FR MATRIX)](#9-katalog-kebutuhan-fitur-fungsional-fr-matrix)
10. [KEBUTUHAN NON-FUNGSIONAL (NFR) & SERVICE LEVEL AGREEMENT](#10-kebutuhan-non-fungsional-nfr--service-level-agreement)
11. [ROADMAP PENGEMBANGAN & RENCANA IMPLEMENTASI](#11-roadmap-pengembangan--rencana-implementasi)

---

## 1. INFORMASI DOKUMEN & KONTROL REVISI

### 1.1 Metadata Dokumen
- **Nama Produk:** LALAMPAH *(Layanan Lacak Mobilitas Pangangkutan Harian)*
- **Klasifikasi Dokumen:** Enterprise Product Requirement Document (PRD)
- **Status:** **Disetujui untuk Pengembangan Lanjutan (Approved Baseline)**
- **Versi Dokumen:** 2.0.0-PROD
- **Target Platform:** Android Native (Kotlin/Jetpack Compose), Web Portal (Laravel 11, React, Inertia.js, Tailwind CSS), Cloud API Engine (REST JSON, Sanctum).
- **Pemangku Kepentingan Utama (Stakeholders):**
  - **Regulator:** Dinas Perhubungan Kota Bandung & Dinas Komunikasi dan Informatika Kota Bandung.
  - **Operator Transportasi:** Perum DAMRI Cabang Bandung, PT Trans Metro Bandung (TMB), Konsorsium Trans Metro Pasundan (TMP).
  - **Pengguna Akhir:** Warga komuter Kota Bandung, pelajar/mahasiswa, dan wisatawan domestik/mancanegara.

### 1.2 Riwayat Revisi
| Versi | Tanggal | Penulis | Perubahan Utama |
| :--- | :--- | :--- | :--- |
| **v1.0.0** | 04/11/2026 | Tim Arsitektur Sistem | Inisiasi arsitektur mobile Android & mock repository. |
| **v1.5.0** | 04/11/2026 | Tim Arsitektur Sistem | Pembentukan backend Laravel 11, integrasi REST API, seeding data transit Kota Bandung. |
| **v2.0.0** | 09/11/2026 | Tim Produk & Arsitektur | Penyusunan PRD Super Lengkap: Matriks 5 Role, Algoritma Anti-Fraud HMAC QRIS, Kamus Data SQL, FR/NFR, dan Panduan Operasional Lapangan. |

---

## 2. EXECUTIVE SUMMARY, VISI PRODUK & ANALISIS STRATEGIS

### 2.1 Latar Belakang & Masalah Lapangan
Kota Bandung sebagai kota metropolitan dengan mobilitas tinggi menghadapi tantangan transportasi yang signifikan:
1. **Ketidakpastian Waktu Tunggu (*Headway Instability*):** Penumpang di halte sering menunggu 30–60 menit tanpa kejelasan posisi bus terkini.
2. **Fragmentasi Tiket & Cara Bayar:** Penumpang harus menyediakan uang pas atau kartu fisik yang berbeda antara TMB, DAMRI, dan TMP.
3. **Ketiadaan Data Manifest Penumpang Real-Time:** Operator armada dan Dishub tidak memiliki data presisi mengenai okupansi penumpang per rute dan per jam, mengakibatkan penumpukan armada kosong atau kekurangan bus di rute padat.
4. **Kecurangan Tiket & Pelaporan Manual:** Penggunaan tiket kertas rentan disobek ganda atau tidak tercatat ke kas pendapatan daerah.

### 2.2 Visi & Pernyataan Nilai (*Value Proposition*)
> *"Menjadikan Lalampah sebagai tulang punggung mobilitas perkotaan cerdas (Smart Urban Transit Backbone) Kota Bandung yang menyatukan armada antarmoda, melacak lokasi bus secara presisi, dan menghadirkan tiket digital QRIS satu pintu yang aman, terpercaya, dan inklusif bagi seluruh lapisan masyarakat."*

### 2.3 Analisis SWOT
| Aspek | Analisis Lapangan |
| :--- | :--- |
| **Strengths (Kekuatan)** | Antarmuka Android Native Jetpack Compose yang sangat ringan, peta Leaflet interaktif bebas memory-leak, keamanan hashing SHA-256 + Salt, integrasi Biometrik, basis data relasional MySQL normalisasi tinggi. |
| **Weaknesses (Kelemahan)** | Ketergantungan pada kestabilan GPS pengemudi dan sinyal internet seluler di beberapa area blank-spot cekungan Bandung. |
| **Opportunities (Peluang)** | Kebijakan Net-Zero Emission Pemkot Bandung, mandatori pembayaran digital QRIS Bank Indonesia, pengalihan subsidi transportasi ke layanan berbasis performa (*Buy The Service - BTS*). |
| **Threats (Ancaman)** | Resistensi awal pengemudi terhadap pelaporan keterisian manual, potensi kemacetan ekstrem di titik pasar tumpah/titik sempit jalan Bandung. |

### 2.4 Analisis Perbandingan (*Benchmarking*)
| Fitur / Parameter | Aplikasi Kemenhub (Teman Bus) | JakLingko Jakarta | KRL Access (KAI) | **Lalampah Bandung** |
| :--- | :---: | :---: | :---: | :---: |
| **Dukungan Rute Khusus Bandung Raya** | Terbatas TMP | ❌ Tidak Ada | Jalur Rel Saja | **100% Seluruh Moda (TMB, TMP, DAMRI)** |
| **Peta Interaktif Real-Time** | ✅ Ada | ✅ Ada | ❌ Teks Saja | **✅ Ada (Leaflet OSM + Scrim UI Smooth)** |
| **Tiket QRIS Masa Berlaku Dinamis (2 Jam)** | ❌ | ✅ Saldo Kartu | ✅ Tiket Barcode | **✅ Ada (QRIS Live TTL Countdown)** |
| **Keamanan Biometrik Android** | ❌ | ❌ | ✅ Fingerprint | **✅ Ada (BiometricPrompt + Hardware Key)** |
| **Proteksi Serangan Brute Force** | Standar | Standar | Standar | **✅ 5x Gagal = Lockout 30s + Banner Realtime** |
| **Dashboard Terpadu Dishub & Operator** | Terpisah | Terpisah | Khusus KAI | **✅ Terpadu Satu Database Multi-Role** |

---

## 3. MATRIKS PERAN PENGGUNA & HAK AKSES (RBAC MATRIX)

Sistem Lalampah menerapkan **Role-Based Access Control (RBAC)** ketat untuk mencegah kebocoran data sensitif antar-pemangku kepentingan.

```mermaid
classDiagram
    class User {
        +BigInt id
        +String name
        +String email
        +String role
        +String phone
        +String main_region
        +authenticate()
        +logout()
    }
    class Penumpang {
        +searchRoute()
        +viewLiveMap()
        +purchaseTicketQRIS()
        +viewDigitalTicket()
        +readNews()
    }
    class PetugasHalte {
        +scanTicketQR()
        +verifyValidity()
        +recordCashPassenger()
        +viewDailyHalteReport()
    }
    class Pengemudi {
        +startDuty()
        +broadcastGPS()
        +updateOccupancy()
        +triggerPanicSOS()
        +endDuty()
    }
    class OperatorArmada {
        +manageFleet()
        +assignDriver()
        +trackBusMaintenance()
        +viewOperatorRevenue()
    }
    class SuperadminDishub {
        +manageTransitRoutes()
        +manageBusStopsGIS()
        +setFaresAndZones()
        +publishEmergencyNews()
        +viewCityWideAnalytics()
    }

    User <|-- Penumpang
    User <|-- PetugasHalte
    User <|-- Pengemudi
    User <|-- OperatorArmada
    User <|-- SuperadminDishub
```

### 3.1 Detail Hak Akses Sumber Daya (*Granular Permission Matrix*)

| Sumber Daya / Resource | Penumpang | Petugas Halte | Pengemudi | Operator Armada | Super Admin Dishub |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Kredensial Profil Pribadi** | CRUD Sendiri | CRUD Sendiri | CRUD Sendiri | CRUD Sendiri | Full CRUD Seluruh Akun |
| **Data Koridor Rute** | Read-Only | Read-Only | Read-Only | Read-Only | **Create, Read, Update, Delete** |
| **Titik Koordinat Halte (GIS)** | Read-Only | Read-Only | Read-Only | Read-Only | **Create, Read, Update, Delete** |
| **Tarif & Kebijakan Subsidi** | Read-Only | Read-Only | Read-Only | Read-Only | **Create, Read, Update, Delete** |
| **Data Fisik Bus & Pelat Nomor** | Read (Publik) | Read-Only | Read (Tugas) | **Create, Read, Update (Armada Sendiri)** | **Audit Full Semua Operator** |
| **Penugasan Supir (Roster)** | ❌ | ❌ | Read (Jadwal) | **Create, Read, Update, Delete** | Read All Audit |
| **Sinyal Telematika GPS** | Read Live | Read Live | **Create Ping (Write GPS)** | Read Live Armada | Read Live Seluruh Kota |
| **Input Keterisian Penumpang** | Read Status | Read Status | **Update (+/-)** | Read Monitor | Read Analytics |
| **Penerbitan Tiket QRIS** | **Create (Beli)** | ❌ | ❌ | ❌ | Read Data Agregat |
| **Verifikasi/Penebusan Tiket** | ❌ (Viewer) | **Update (Scan -> Used)** | ❌ | ❌ | Audit Log Forensik |
| **CMS Berita & Pengumuman** | Read-Only | Read-Only | Read-Only | Read-Only | **Create, Read, Update, Publish** |
| **Laporan Finansial & BTS** | History Sendiri | Rekap Shift Halte | ❌ | Rekapitulasi Operator | **Rekapitulasi Keuangan Kota** |

---

## 4. ARSITEKTUR SISTEM & TOPOLOGI TEKNOLOGI

### 4.1 Topologi Jaringan & Distribusi Sistem

```mermaid
flowchart TB
    subgraph EdgeClients["Client Tier (Multi-Platform Clients)"]
        A1["📱 Penumpang: Android App (Kotlin Compose, Material 3)"]
        A2["🎫 Petugas: PWA / Tablet Halte Scanner"]
        A3["🚍 Pengemudi: Mobile Telematics Beacon Interface"]
        A4["💻 Pengelola: Web Portal (React, Inertia.js, Tailwind CSS)"]
    end

    subgraph SecurityGateway["Gateway & Protection Tier"]
        B1["🛡️ Cloudflare WAF / HTTPS Reverse Proxy"]
        B2["🔐 Laravel Sanctum Stateful & Bearer Guard"]
        B3["⏱️ API Rate Limiter (Brute-Force & Flood Protection)"]
    end

    subgraph CoreBackend["Application & Domain Tier (Laravel 11 Enterprise)"]
        C1["🗺️ Route & Intermodal GIS Service"]
        C2["🛰️ Telematics Ingestion & GPS Smoothing Engine"]
        C3["🎟️ QRIS Cryptographic Ticket Issuance & Verification Engine"]
        C4["📰 Public Transit CMS & Push Notification Dispatcher"]
        C5["📊 Audit, Fleet Analytics & Billing Reconciler"]
    end

    subgraph StorageLayer["Data & Persistence Tier"]
        D1[("🗄️ Primary Database: MySQL 8.x (InnoDB, Spatial GIS Indexes)")]
        D2[("⚡ Cache & Live State: Redis (GPS Telematics Key-Value)")]
        D3[("📦 Media Store: Encrypted Local Disk / S3 Compatible Storage")]
    end

    subgraph ExternalThirdParty["Third-Party Transit Ecosystem"]
        E1["💳 Bank Indonesia National QRIS Gateway / Switching Engine"]
        E2["🗺️ OpenStreetMap / Leaflet High-Res Vector Tile Servers"]
        E3["🔔 Google Firebase Cloud Messaging (FCM High-Priority Push)"]
    end

    EdgeClients -->|HTTPS TLS 1.3| SecurityGateway
    SecurityGateway --> CoreBackend
    CoreBackend <--> StorageLayer
    CoreBackend <--> ExternalThirdParty
```

### 4.2 Stack Teknologi Terpilih
1. **Frontend Mobile (Penumpang):**
   - **Bahasa & Framework:** Kotlin 2.2+, Jetpack Compose, Material 3.
   - **Navigasi & Arsitektur:** Jetpack Navigation Compose, MVVM + Clean Architecture, Kotlin Coroutines, StateFlow.
   - **Pemetaan & Lokasi:** Leaflet.js via Android WebView terisolasi aman (Zero-Memory-Leak release handler), OpenStreetMap tiles.
   - **Kamera & Pemindai:** Android CameraX, Google ML Kit Barcode Scanning API.
   - **Keamanan Perangkat:** `androidx.biometric:biometric:1.2.0-alpha05`, Android Keystore API.
2. **Frontend Web & Portal Manajemen (Dishub, Operator, Petugas):**
   - **Framework:** Laravel 11 dengan Inertia.js (React 18+).
   - **Styling & Komponen:** Tailwind CSS, Heroicons, Headless UI.
   - **Pemetaan Web:** Leaflet React / React-Map-GL untuk Command Center GIS.
3. **Backend API & Service Core:**
   - **Bahasa & Framework:** PHP 8.5+ Enterprise, Laravel 11 LTS.
   - **Autentikasi:** Laravel Sanctum (Tokenized Bearer Auth untuk Mobile, Session Guard untuk Web).
   - **Database:** MySQL 8.0 dengan indeks geospasial (`latitude`, `longitude`), InnoDB engine.

---

## 5. KAMUS DATA & SPESIFIKASI DATABASE (DATA DICTIONARY)

Database terpusat bernama `lalampah_db` dinormalisasi hingga bentuk normal ketiga (3NF) untuk menjamin integritas relasi antar-entitas.

### 5.1 Tabel: `users` (Pengguna Multi-Role)
Menyimpan identitas seluruh entitas pengguna di dalam ekosistem.
| Nama Kolom | Tipe Data | Nullable | Keterangan / Default |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment, Primary Key |
| `name` | `VARCHAR(255)` | NO | Nama lengkap pengguna / pejabat operasional |
| `email` | `VARCHAR(255)` | NO | Alamat email unik untuk otentikasi |
| `phone` | `VARCHAR(30)` | YES | Nomor ponsel (format: +62xxx) |
| `role` | `ENUM('superadmin', 'operator', 'petugas', 'pengemudi', 'penumpang')` | NO | Default: `'penumpang'` |
| `main_region` | `VARCHAR(100)` | NO | Wilayah domisili / unit penugasan (contoh: Kota Bandung) |
| `password` | `VARCHAR(255)` | NO | Bcrypt / SHA-256 Hashed password string |
| `remember_token`| `VARCHAR(100)` | YES | Token sesi browser |
| `created_at` | `TIMESTAMP` | YES | Waktu pendaftaran |
| `updated_at` | `TIMESTAMP` | YES | Waktu perubahan profil |

### 5.2 Tabel: `transit_routes` (Koridor Rute Transit)
Menyimpan data master trayek bus kota Bandung.
| Nama Kolom | Tipe Data | Nullable | Keterangan / Default |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment, Primary Key |
| `code` | `VARCHAR(50)` | NO | Kode unik rute (contoh: `TMB-01`, `TMP-04D`) |
| `name` | `VARCHAR(255)` | NO | Nama resmi koridor (contoh: Koridor 1 Cibiru - Elang) |
| `origin` | `VARCHAR(150)` | NO | Titik awal keberangkatan |
| `destination` | `VARCHAR(150)` | NO | Titik akhir pemberhentian |
| `fare` | `INT UNSIGNED` | NO | Tarif flat perjalanan dalam Rupiah (contoh: 5000) |
| `color_hex` | `VARCHAR(20)` | NO | Warna identitas koridor di peta (contoh: `#10B981`) |
| `operating_hours`| `VARCHAR(100)` | NO | Jam dinas operasional (contoh: `05:30 - 21:00 WIB`) |
| `service_type` | `VARCHAR(100)` | NO | Moda: Trans Metro Bandung, TMP, DAMRI |
| `is_active` | `TINYINT(1)` | NO | Status operasional trayek (Default: 1) |
| `created_at` | `TIMESTAMP` | YES | Waktu pencatatan rute |
| `updated_at` | `TIMESTAMP` | YES | Waktu pembaruan rute |

### 5.3 Tabel: `bus_stops` (Titik Halte & Shelter)
Menyimpan koordinat geografis halte untuk pelacakan dan rute.
| Nama Kolom | Tipe Data | Nullable | Keterangan / Default |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment, Primary Key |
| `transit_route_id`| `BIGINT UNSIGNED` | NO | Foreign Key mengarah ke `transit_routes.id` (Cascade) |
| `name` | `VARCHAR(255)` | NO | Nama resmi halte (contoh: Halte Alun-Alun Bandung) |
| `latitude` | `DECIMAL(10, 7)` | NO | Titik lintang koordinat bumi (WGS84) |
| `longitude` | `DECIMAL(10, 7)` | NO | Titik bujur koordinat bumi (WGS84) |
| `sequence_order`| `INT UNSIGNED` | NO | Urutan nomor halte pada koridor (1, 2, 3...) |
| `has_shelter` | `TINYINT(1)` | NO | Fasilitas shelter fisik (1: Ada, 0: Plang Bus Stop) |
| `created_at` | `TIMESTAMP` | YES | Stempel waktu pembuatan |
| `updated_at` | `TIMESTAMP` | YES | Stempel waktu pembaruan |

### 5.4 Tabel: `buses` (Armada Kendaraan)
Menyimpan inventaris unit bus, supir yang bertugas, dan koordinat dinamis terkini.
| Nama Kolom | Tipe Data | Nullable | Keterangan / Default |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment, Primary Key |
| `transit_route_id`| `BIGINT UNSIGNED` | YES | Foreign Key mengarah ke `transit_routes.id` (Null on delete) |
| `plate_number` | `VARCHAR(30)` | NO | Nomor polisi armada (Unique, contoh: `D 7812 AB`) |
| `operator_name`| `VARCHAR(150)` | NO | Operator pemilik unit (DAMRI, Konsorsium TMB) |
| `driver_name` | `VARCHAR(150)` | YES | Nama supir yang sedang memegang shift dinas |
| `status` | `ENUM('active', 'idle', 'maintenance')` | NO | Default: `'active'` |
| `current_lat` | `DECIMAL(10, 7)` | NO | Lintang GPS telematika terkini |
| `current_lng` | `DECIMAL(10, 7)` | NO | Bujur GPS telematika terkini |
| `capacity` | `INT UNSIGNED` | NO | Total kapasitas muatan penumpang (kursi + berdiri) |
| `current_passengers`| `INT UNSIGNED` | NO | Jumlah penumpang di dalam armada saat ini |
| `created_at` | `TIMESTAMP` | YES | Waktu pendaftaran bus |
| `updated_at` | `TIMESTAMP` | YES | Waktu transmisi GPS terakhir |

### 5.5 Tabel: `digital_tickets` (Tiket Transaksi QRIS)
Menyimpan transaksi pembayaran dan siklus hidup validitas tiket.
| Nama Kolom | Tipe Data | Nullable | Keterangan / Default |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment, Primary Key |
| `ticket_code` | `VARCHAR(100)` | NO | Kode unik tiket kriptografis (contoh: `TKT-991A88B7`) |
| `user_id` | `BIGINT UNSIGNED` | NO | Foreign Key mengarah ke `users.id` (Pembeli) |
| `transit_route_id`| `BIGINT UNSIGNED` | NO | Foreign Key mengarah ke `transit_routes.id` (Rute) |
| `fare` | `INT UNSIGNED` | NO | Nominal harga tiket yang dibayarkan |
| `payment_method`| `VARCHAR(50)` | NO | Metode bayar: `'QRIS'`, `'ShopeePay'`, `'DANA'`, `'GoPay'` |
| `status` | `ENUM('active', 'used', 'expired')` | NO | Default: `'active'` |
| `issued_at` | `TIMESTAMP` | NO | Waktu transaksi tiket berhasil diterbitkan |
| `valid_until` | `TIMESTAMP` | NO | Batas waktu kedaluwarsa tiket (Persis 2 Jam setelah issued) |
| `created_at` | `TIMESTAMP` | YES | Stempel waktu pembuatan baris |
| `updated_at` | `TIMESTAMP` | YES | Waktu perubahan status (contoh: saat discan jadi used) |

### 5.6 Tabel: `news_articles` (Berita & Pengumuman Transit)
Menyimpan rilis informasi operasional kota, pengalihan rute, dan promo transit.
| Nama Kolom | Tipe Data | Nullable | Keterangan / Default |
| :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment, Primary Key |
| `title` | `VARCHAR(255)` | NO | Judul artikel pengumuman |
| `category` | `VARCHAR(100)` | NO | Kategori: INFO KORIDOR, PENGALIHAN ARUS, TARIF |
| `author` | `VARCHAR(100)` | NO | Penulis: Dishub Kota Bandung |
| `read_time` | `VARCHAR(50)` | NO | Estimasi waktu baca (contoh: '3 Menit Baca') |
| `summary` | `TEXT` | NO | Ringkasan singkat untuk kartu pratinjau |
| `content` | `LONGTEXT` | NO | Isi lengkap pengumuman resmi |
| `image_url` | `VARCHAR(500)` | YES | URL gambar sampul |
| `is_published` | `TINYINT(1)` | NO | Status tayang artikel (1: Tayang, 0: Draf) |
| `published_at` | `TIMESTAMP` | NO | Tanggal efektif penayangan |
| `created_at` | `TIMESTAMP` | YES | Stempel waktu input draf |
| `updated_at` | `TIMESTAMP` | YES | Stempel waktu revisi konten |

---

## 6. ALUR PENGGUNAAN & SPESIFIKASI USE CASE (WORKFLOWS)

### 6.1 UC-01: Autentikasi Keamanan & Registrasi Pengguna
```mermaid
sequenceDiagram
    autonumber
    actor U as Penumpang
    participant App as Android Client
    participant Sec as SecurityAuthManager
    participant API as Laravel Backend
    participant DB as MySQL Database

    U->>App: Input Email & Password
    App->>Sec: Validasi Kekuatan Sandi & Brute-Force Check
    alt Percobaan Gagal >= 5 kali
        Sec-->>App: Kunci Form (Lockout 30s)
        App-->>U: Tampilkan Banner Merah & Countdown Timer
    else Percobaan Valid
        App->>API: POST /api/v1/auth/login (email, password)
        API->>DB: Query User by Email
        DB-->>API: User Record (Hash & Salt)
        API->>API: Verifikasi Bcrypt/SHA-256
        alt Kredensial Cocok
            API->>DB: Terbitkan Personal Access Token (Sanctum)
            API-->>App: HTTP 200 OK (Token, Profil User)
            App->>Sec: Simpan Sesi Terenkripsi & Enable Biometrik
            App-->>U: Navigasi ke Beranda (Wilujeng Sumping)
        else Kredensial Salah
            API-->>App: HTTP 401 Unauthorized
            App->>Sec: Rekam Gagal (+1)
            App-->>U: Tampilkan Peringatan: "Sisa kesempatan: Nx"
        end
    end
```

### 6.2 UC-02: Siklus Hidup Tiket Digital QRIS (Pembelian hingga Penebusan)
Setiap tiket memiliki **Time-To-Live (TTL) persis 120 menit (2 Jam)** sejak pembayaran berhasil.
```mermaid
stateDiagram-v2
    [*] --> DRAFT: Penumpang Memilih Rute & Klik Beli Tiket
    DRAFT --> PENDING_PAYMENT: Sistem Membuka Dialog QRIS
    PENDING_PAYMENT --> ACTIVE: Transaksi Dikonfirmasi Bank / Saldo Terpotong
    
    state ACTIVE {
        [*] --> COUNTDOWN_RUNNING: Hitung Mundur 2 Jam Dimulai
        COUNTDOWN_RUNNING --> VERIFIED: Discan oleh Petugas Halte Sebelum 2 Jam
        COUNTDOWN_RUNNING --> TIME_EXPIRED: Waktu Melebihi 2 Jam & Belum Digunakan
    }

    VERIFIED --> USED: Petugas Mengonfirmasi Penumpang Naik Bus
    TIME_EXPIRED --> EXPIRED: Tiket Dinyatakan Hangus Otomatis
    USED --> [*]: Siklus Perjalanan Selesai
    EXPIRED --> [*]: Tiket Tidak Dapat Digunakan Lagi
```

### 6.3 UC-03: Penyiaran Telematika Posisi Bus oleh Pengemudi
1. **Inisialisasi Dinas:** Supir masuk ke dashboard driver, memilih pelat nomor armada (`D 7812 AB`) dan koridor rute (`TMB-01`), lalu menekan tombol hijau *"Mulai Dinas"*.
2. **Ping Transmisi:** Perangkat supir mengirimkan payload geolokasi latar belakang setiap 5 detik:
   ```json
   POST /api/v1/buses/telematics
   {
       "plate_number": "D 7812 AB",
       "latitude": -6.921865,
       "longitude": 107.606978,
       "current_passengers": 24,
       "speed_kmh": 32.5,
       "timestamp": 1731145200
   }
   ```
3. **Penyimpanan Cepat:** Server menyimpan koordinat ke memori cache dan mengupdate tabel `buses`.
4. **Penerimaan Penumpang:** Aplikasi Android penumpang yang sedang membuka tab *"Rute"* menerima pembaruan posisi bus secara mulus (*smooth marker movement*).
5. **Kondisi Darurat (SOS):** Jika supir mengalami kendala rem blong atau gangguan keamanan, supir menekan tombol darurat merah *"PANIC SOS"*, yang langsung memicu alarm audio visual di Command Center Dishub.

---

## 7. DESAIN BRIEF, BRAND GUIDELINE & DESIGN SYSTEM

### 7.1 Filosofi Logo & Lambang Visual
- **Tiga Titik Penghubung & Garis Panah Melejit:** Menyimbolkan integrasi transit antarmoda yang terus bergerak maju (*progressive mobility*).
- **Siluet Budaya Gedung Sate:** Menandakan legitimasi dan pengayoman Pemerintah Daerah Kota Bandung.
- **Siluet Kontur Pegunungan Parahyangan:** Mewakili bentang alam Bandung yang dikelilingi pegunungan asri.
- **Dua Garis Gelombang Hijau & Biru:** Menyimbolkan kelancaran arus lalu lintas yang rendah emisi (*Green Clean Transit*).

### 7.2 Spesifikasi Token Desain Warna
```css
/* Primary Action & Brand Identity */
--lalampah-green-500: #10B981;  /* Emerald Hijau Utama: Tombol aksi, rute TMB, status sukses */
--lalampah-green-600: #059669;  /* Hijau Gelap: State tombol ditekan (pressed) */
--lalampah-green-50:  #ECFDF5;  /* Hijau Sangat Lembut: Background kartu aktif & badge */

--lalampah-blue-700:  #0C4A9E;  /* Biru Heritage Dishub: Header resmi, branding kota */
--lalampah-blue-500:  #2563EB;  /* Biru Terang: Koridor rute TMP, ikon navigasi */
--lalampah-blue-50:   #EFF6FF;  /* Biru Lembut: Latar belakang modul bantuan */

/* Semantic States */
--lalampah-amber-500: #F59E0B;  /* Oranye Kuning: Peringatan headway, kapasitas bus sedang */
--lalampah-red-500:   #EF4444;  /* Merah Peringatan: Bus penuh, form lockout, tiket hangus */
--lalampah-red-50:    #FEF2F2;  /* Latar belakang peringatan brute-force */

/* Neutral Dark & Surface */
--lalampah-slate-900: #0F172A;  /* Judul teks utama, tipografi tegas */
--lalampah-slate-600: #475569;  /* Teks deskripsi dan panduan */
--lalampah-slate-400: #94A3B8;  /* Placeholder input & garis pemisah sekunder */
--lalampah-slate-200: #E2E8F0;  /* Garis border komponen & divider */
--lalampah-slate-50:  #F8FAFC;  /* Latar belakang kanvas aplikasi */
--lalampah-pure-white: #FFFFFF;  /* Latar belakang kartu dan sheet */
```

### 7.3 Skala Tipografi & Hirarki Visual
Aplikasi mengadopsi standar **Material 3 Typography Scale**:
- **Display Large (28sp, Bold, Tracking -0.5sp):** Salam pembuka ("Wilujeng Sumping").
- **Headline Medium (20sp, Bold, Tracking 0sp):** Judul kartu rute dan nama koridor.
- **Title Medium (16sp, SemiBold, Tracking 0.15sp):** Nama halte dan sub-judul form.
- **Body Large (14sp, Regular, Line-height 20sp):** Isi artikel berita dan instruksi tiket.
- **Body Medium (12sp, Medium, Line-height 17sp):** Label input form, detail tarif, dan jam dinas.
- **Label Small (10.5sp, SemiBold, Tracking 0.5sp):** Badge status (SELESAI, AKTIF, TERKUNCI).

### 7.4 Aturan Ergonomi Layar (*Edge-to-Edge Compliance*)
1. Seluruh layar **wajib** berstatus transparan di belakang bilah sistem (*status bar & navigation bar*).
2. Konten atas wajib menggunakan `Modifier.statusBarsPadding()` agar tidak tertabrak kamera *punch-hole*.
3. Konten bawah (daftar scroll dan navbar mengambang) wajib memiliki `Modifier.navigationBarsPadding()` dengan lapisan *gradient scrim fade* (28dp) sehingga teks paling bawah dapat dibaca tanpa terpotong oleh garis gestur HP Android.

---

## 8. STANDAR KEAMANAN SIBER, ENKRIPSI & ANTI-FRAUD

Keamanan dirancang dengan mengacu pada **OWASP Mobile Application Security Verification Standard (MASVS Level 2)** dan **OWASP Top 10 API Security 2023**.

### 8.1 Keamanan Aplikasi Mobile Penumpang
1. **Hashing Kredensial Berbasis Salt Unik:**
   - Implementasi: `SecurityAuthManager.hashPassword(plainText, salt)`.
   - Menggunakan fungsi ringkasan kriptografis **SHA-256** dengan garam (*salt*) acak UUID v4 sepanjang 36 karakter unik per akun.
   - Tidak ada kata sandi yang dikirim atau disimpan secara terbuka (*plain-text*).
2. **Proteksi Serangan Kamus / Brute-Force Rate Limiting:**
   - Parameter: Maksimal 5 kali salah kata sandi berturut-turut.
   - Penalti: Penguncian tombol MASUK selama **30 detik** (*Cooldown Timer*).
   - Indikator: Banner merah dengan hitung mundur detik secara langsung (*live countdown*).
3. **Autentikasi Biometrik Tingkat Perangkat Keras:**
   - Menggunakan pustaka resmi Android Jetpack `androidx.biometric:biometric:1.2.0-alpha05`.
   - Autentikasi memanfaatkan sensor sidik jari atau pengenalan wajah perangkat dengan fallback kata sandi internal.
4. **Validasi Sesi & Sanitasi Token (Sanctum Integration):**
   - Token sesi disimpan di memori internal privat aplikasi (`MODE_PRIVATE`).
   - Setiap token memiliki stempel waktu kedaluwarsa 30 hari.
   - Tombol *Keluar Akun* (*Logout*) membersihkan seluruh session cache dan menghapus tumpukan backstack navigasi (`popUpTo(0)`), mencegah navigasi kembali ke area terotentikasi.

### 8.2 Algoritma Anti-Fraud Tiket QRIS (Mencegah Screenshot Sharing)
Untuk mencegah satu tiket QRIS di-screenshot dan digunakan oleh banyak orang secara bersamaan, Lalampah menerapkan **Dynamic Cryptographic Payload**:
```text
QR_PAYLOAD = Base64( TicketCode + "|" + UserID + "|" + ValidUntilTimestamp + "|" + HMAC_SHA256(SecretKey, TicketCode + ValidUntilTimestamp) )
```
- Petugas halte yang memindai QR code akan mengekstrak payload tersebut.
- Aplikasi pemindai mencocokkan tanda tangan HMAC dengan server. Jika stempel waktu sudah kedaluwarsa atau tanda tangan tidak cocok, tiket otomatis ditolak dalam waktu < 500 ms.

### 8.3 Keamanan Sisi Server (Laravel & Database)
1. **Perlindungan SQL Injection:** 100% kueri database menggunakan PDO *Prepared Statements* via Laravel Eloquent ORM.
2. **CORS & CSRF Guard:** Seluruh rute formulir web dilindungi oleh token CSRF ganda, dan origin API Android diverifikasi melalui otentikasi Sanctum Bearer Token.
3. **Data Protection at Rest:** Data sensitif pengguna (kata sandi, token) terenkripsi di dalam MySQL dengan *Bcrypt cost factor 12*.

---

## 9. KATALOG KEBUTUHAN FITUR FUNGSIONAL (FR MATRIX)

### 9.1 Modul Penumpang Mobile (FR-PNP)
- **FR-PNP-001 (Autentikasi Cerdas):** Pengguna dapat mendaftar dan masuk menggunakan email/kata sandi, biometrik sidik jari, atau Google Sign-In.
- **FR-PNP-002 (Peta Koridor Interaktif):** Pengguna dapat melihat seluruh rute bus Kota Bandung di atas peta Leaflet lengkap dengan kode warna trayek.
- **FR-PNP-003 (Pelacakan Bus Live):** Pengguna dapat melihat marker posisi bus bergerak secara langsung di peta beserta estimasi waktu kedatangan (ETA).
- **FR-PNP-004 (Info Keterisian Bus):** Pengguna dapat melihat indikator keterisian bus (Hijau: Kosong, Kuning: Sedang, Merah: Padat) sebelum memutuskan naik.
- **FR-PNP-005 (Penerbitan Tiket QRIS):** Pengguna dapat menerbitkan tiket digital instan dengan memilih rute dan membayar via QRIS/e-wallet.
- **FR-PNP-006 (Hitung Mundur Tiket 2 Jam):** Tiket digital menampilkan hitung mundur waktu aktif (*countdown*) 2 jam secara *real-time*.
- **FR-PNP-007 (Portal Berita Dishub):** Pengguna dapat membaca rilis resmi info pengalihan arus, perbaikan halte, dan promo tarif transit.
- **FR-PNP-008 (Riwayat & Profil Konsisten):** Pengguna dapat meninjau riwayat perjalanan masa lalu dan menyinkronkan data profil antarlayar.

### 9.2 Modul Super Admin Dishub Kota Bandung (FR-DSH)
- **FR-DSH-001 (Manajemen Koridor Rute):** Superadmin dapat menambah, mengubah tarif, mengatur warna jalur, dan menonaktifkan trayek bus.
- **FR-DSH-002 (Peta Halte GIS Editor):** Superadmin dapat menentukan titik koordinat latitude/longitude halte baru dengan sekali klik pada peta satelit.
- **FR-DSH-003 (Emergency Broadcast CMS):** Superadmin dapat menyiarkan pengumuman darurat bertanda penting yang memunculkan pop-up instan di seluruh HP penumpang.
- **FR-DSH-004 (Analitik Kepadatan Kota):** Superadmin dapat mengunduh grafik okupansi komuter per jam dan per koridor dalam format PDF/Excel untuk evaluasi subsidi BTS.
- **FR-DSH-005 (Audit Forensik Tiket):** Superadmin dapat menelusuri data riwayat seluruh tiket QRIS yang diterbitkan dan dipindai di halte mana pun.

### 9.3 Modul Operator Armada Bus (DAMRI / TMB / TMP) (FR-OPS)
- **FR-OPS-001 (Inventaris Armada):** Operator dapat mendaftarkan unit bus baru, nomor pelat polisi, nomor lambung, kapasitas kursi, dan operator konsorsium.
- **FR-OPS-002 (Penjadwalan Roster Supir):** Operator dapat menugaskan pengemudi terdaftar ke unit bus tertentu sesuai shift kerja harian.
- **FR-OPS-003 (Manajemen Pemeliharaan / Uji KIR):** Operator dapat menandai status bus (*Siap Jalan*, *Perawatan*, *Mogok*) dan mencatat masa berlaku uji KIR.
- **FR-OPS-004 (Live Fleet Radar):** Operator dapat memantau seluruh armada miliknya di peta komando secara terpusat untuk mendeteksi penumpukan bus di satu titik.
- **FR-OPS-005 (Rekapitulasi Ritase & Finansial):** Operator dapat memantau jumlah ritase perjalanan yang diselesaikan bus miliknya untuk klaim pembayaran layanan.

### 9.4 Modul Petugas Halte / Verifikator Loket (FR-PET)
- **FR-PET-001 (Web Scanner Cepat):** Petugas dapat membuka halaman kamera pemindai di browser tablet/HP loket halte tanpa instalasi rumit.
- **FR-PET-002 (Verifikasi Tiket Sub-Detik):** Scanner membaca QR code penumpang dalam tempo < 500 milidetik dan memvalidasi keasliannya ke database.
- **FR-PET-003 (Notifikasi Visual & Audio):** Layar berubah **HIJAU** dengan suara bel nada ganda jika tiket sah, dan **MERAH** dengan suara peringatan jika tiket sudah terpakai/kedaluwarsa.
- **FR-PET-004 (Pencatatan Penumpang Tunai/Lansia):** Tombol cepat di layar scanner untuk mencatat penumpang kategori khusus (lansia gratis/tunai darurat) agar manifest tetap sinkron.
- **FR-PET-005 (Rekapitulasi Shift Harian):** Petugas dapat melihat total penumpang yang masuk melalui haltenya selama shift tugas berlangsung.

### 9.5 Modul Pengemudi / Driver Interface (FR-DRV)
- **FR-DRV-001 (Mulai/Akhiri Dinas):** Pengemudi dapat menekan satu tombol besar *"Mulai Dinas"* saat berangkat dari terminal dan *"Selesai Dinas"* saat kembali ke pool.
- **FR-DRV-002 (Penyiaran Koordinat Latar Belakang):** Aplikasi secara otomatis mentransmisikan koordinat GPS pengemudi ke server setiap interval 5 detik.
- **FR-DRV-003 (Trigger Keterisian Penumpang):** Antarmuka sederhana dua tombol sentuh besar `[ + Naik ]` dan `[ - Turun ]` untuk memperbarui estimasi keterisian bus dengan mudah.
- **FR-DRV-004 (Tombol Darurat Panic SOS):** Pengemudi dapat menekan tombol darurat jika terjadi insiden kecelakaan atau tindak kriminalitas di dalam bus.

---

## 10. KEBUTUHAN NON-FUNGSIONAL (NFR) & SERVICE LEVEL AGREEMENT

### 10.1 Parameter Kinerja & Skalabilitas (Performance)
- **Waktu Muat Awal Aplikasi (Cold Start):** Aplikasi Android harus siap menerima interaksi pengguna dalam waktu $\le$ 1.5 detik pada perangkat menengah (*mid-range smartphone*).
- **Toleransi Beban Bersamaan (Concurrency):** Backend API harus mampu menangani minimal **5.000 permintaan per detik (RPS)** tanpa penurunan performa dengan utilisasi CPU server di bawah 70%.
- **Latensi Respon API:**
  - Endpoint Pembacaan Rute & Berita: $\le$ 200 ms.
  - Endpoint Verifikasi Tiket Halte: $\le$ 400 ms.
  - Transmisi GPS Telematika Armada: $\le$ 150 ms.

### 10.2 Keandalan & Ketersediaan (Reliability & Availability)
- **Service Level Agreement (SLA):** Ketersediaan server backend minimal **99.5% per bulan** (waktu henti terencana untuk pemeliharaan maksimal 3.6 jam per bulan di luar jam sibuk: pukul 01.00–04.00 WIB).
- **Ketahanan Crash (Crash-Free Users):** Target stabilitas aplikasi mobile di atas **99.8% crash-free sessions**.

### 10.3 Aksesibilitas & Kompatibilitas (Usability & Compatibility)
- **Kompatibilitas Sistem Operasi:** Mendukung Android 7.0 (API Level 24) hingga Android 15 (API Level 35).
- **Adaptasi Resolusi Layar:** Tampilan harus responsif dan tidak terpotong dari layar HP kecil (4.7 inci / rasio 16:9) hingga HP layar panjang modern (rasio 20:9 dan 21:9) serta tablet.
- **Lokalisasi Bahasa:** Antarmuka mendukung penuh **Bahasa Indonesia** dengan sentuhan keramahan budaya lokal Sunda (*"Wilujeng Sumping"*).

---

## 11. ROADMAP PENGEMBANGAN & RENCANA IMPLEMENTASI

Implementasi ekosistem Lalampah dibagi ke dalam 4 fase strategis:

```mermaid
gantt
    title Roadmap Peluncuran Ekosistem Lalampah Kota Bandung
    dateFormat  YYYY-MM-DD
    section Fase 1: Baseline
    UI/UX Jetpack Compose Mobile Penumpang  :done, f1_1, 2026-10-23, 2026-11-02
    Keamanan Login, Biometrik & SHA-256     :done, f1_2, 2026-11-03, 2026-11-04
    Setup Backend Laravel 11 & MySQL Schema :done, f1_3, 2026-11-04, 2026-11-04
    section Fase 2: Operasional Web
    Modul Verifikasi Tiket (Petugas Halte)  :active, f2_1, 2026-11-10, 2026-11-17
    Modul Penugasan Supir & Armada (Operator):f2_2, 2026-11-18, 2026-11-25
    Portal GIS Halte & CMS Darurat (Dishub) :f2_3, 2026-11-26, 2026-12-03
    section Fase 3: Telematika
    Aplikasi Driver Telematics & GPS Ping   :f3_1, 2026-12-04, 2026-12-15
    Integrasi Live WebSocket Bus Tracking   :f3_2, 2026-12-16, 2026-12-25
    section Fase 4: Uji Coba Kota
    Uji Coba Pilot (TMB Koridor 1 Cibiru)   :f4_1, 2026-12-26, 2027-01-15
    Peluncuran Resmi Publik Kota Bandung    :f4_2, 2027-01-16, 2027-01-31
```

---

## 12. LEMBAR PENGESAHAN DOKUMEN

Dokumen **Product Requirement Document (PRD)** ini telah disusun secara komprehensif sebagai acuan tunggal (*single source of truth*) dalam pengembangan ekosistem **Lalampah Bandung**. 

Seluruh spesifikasi teknis, skema basis data, dan standar keamanan di atas mengikat seluruh tim pengembang peranti lunak, penjamin mutu (*Quality Assurance*), dan operasional lapangan transportasi kota.

*Disahkan di Bandung, Jawa Barat.*  
**Tim Inovasi & Transformasi Digital Mobilitas Perkotaan — LALAMPAH ECOSYSTEM.**
