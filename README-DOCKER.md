# 🐳 Petunjuk Menjalankan Lalampah Web Menggunakan Docker

Dokumentasi ini menjelaskan langkah-langkah untuk menjalankan aplikasi **Lalampah Web** (Laravel 12, Inertia React, PostgreSQL 16, Nginx, PHP-FPM) secara terisolasi dan mandiri di dalam container Docker.

---

## 📋 Prasyarat
- **Docker Desktop** (atau Docker Engine + Docker Compose) sudah terpasang dan berstatus aktif (*running*).

---

## 🚀 1. Menjalankan Aplikasi (Production Ready)

Cukup jalankan satu perintah berikut di terminal root proyek:

```bash
docker compose up -d --build
```

Container akan otomatis:
1. Mengompilasi frontend React + Vite ke dalam aset statis yang optimal.
2. Memasang seluruh dependensi PHP / Composer secara teroptimasi.
3. Menyiapkan database PostgreSQL 16 (`lalampah_db`).
4. Menjalankan migrasi database (`php artisan migrate --force`).
5. Mengisi data awal (*seeders*) rute, halte, bus, berita, dan akun default (`php artisan db:seed --force`).
6. Menjalankan Nginx dan PHP-FPM 8.3 di port **8000**.

Buka browser Anda dan akses:
👉 **http://localhost:8000**

---

## 🔑 Akun Bawaan (Default Credentials)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Superadmin (Dishub)** | `admin@lalampah.bandung.go.id` | `Lalampah123!` |
| **Operator (DAMRI)** | `operator@damri.co.id` | `Lalampah123!` |
| **Petugas Halte** | `petugas.alunalun@lalampah.id` | `Lalampah123!` |
| **Penumpang Umum** | `penumpang@lalampah.id` | `Lalampah123!` |

---

## 🛠️ Perintah Pengelolaan Penting

### Melihat Status & Log Container
```bash
# Cek container yang sedang berjalan
docker compose ps

# Melihat log aplikasi secara realtime
docker compose logs -f app

# Melihat log database PostgreSQL
docker compose logs -f postgres
```

### Menghentikan Container
```bash
# Matikan tanpa menghapus volume data
docker compose down

# Matikan dan hapus volume database jika ingin reset total dari nol
docker compose down -v
```

### Menjalankan Perintah Artisan di Dalam Docker
```bash
# Contoh: menjalankan migrasi ulang / status migrasi
docker compose exec app php artisan migrate:status

# Contoh: membersihkan cache
docker compose exec app php artisan optimize:clear

# Masuk ke shell container
docker compose exec app sh
```

---

## 💻 2. Menjalankan Mode Development (Hot-Reload / Live Edit)

Jika Anda ingin perubahan kode langsung terrefleksi tanpa harus rebuild image Docker, gunakan file compose dev:

```bash
docker compose -f docker-compose.dev.yml up -d
```

