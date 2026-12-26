# Sistem Peminjaman Buku Perpustakaan (REST API)

REST API untuk mengelola peminjaman buku perpustakaan, dibangun dengan:

- **Node.js + Express 5**
- **Sequelize 6** (ORM) + **PostgreSQL**
- **JSON Web Token (JWT)** untuk autentikasi & otorisasi
- **bcrypt** untuk hashing password
- **Google Gemini API (gratis)** untuk fitur Chatbot AI

> Dokumentasi SRS singkat (ERD + Use Case) ada di [docs/SRS-Peminjaman-Buku.md](docs/SRS-Peminjaman-Buku.md).

---

## 1. Struktur Folder

```
Project/
├── config/
│   ├── config.js        # Konfigurasi database (development/production)
│   └── db.js            # Koneksi & sinkronisasi database
├── controller/
│   ├── authController.js      # Register & login
│   ├── userController.js      # CRUD anggota (admin)
│   ├── bukuController.js      # CRUD buku
│   ├── peminjamanController.js# Transaksi pinjam/kembali + denda
│   └── chatbotController.js   # Chatbot AI Gemini
├── middleware/
│   ├── authMiddleware.js      # Validasi token JWT
│   └── roleMiddleware.js      # Pembatasan akses per role
├── models/
│   ├── index.js
│   ├── user.js
│   ├── buku.js
│   ├── peminjaman.js
│   └── detailpeminjaman.js
├── routes/
│   └── api.js                # Semua endpoint
├── seeders/
│   └── seed.js               # Data awal (admin, anggota, buku)
├── docs/
│   ├── SRS-Peminjaman-Buku.md
│   ├── erd.mmd               # Sumber diagram ERD (Mermaid)
│   └── usecase.mmd           # Sumber diagram Use Case (Mermaid)
├── .env.example
├── index.js                  # Entry point
└── package.json
```

---

## 2. Cara Menjalankan

### 2.1. Prasyarat
- Node.js (v18+)
- PostgreSQL yang sedang berjalan

### 2.2. Konfigurasi Environment
Salin `.env.example` menjadi `.env`, lalu isi:

```bash
copy .env.example .env   # Windows
```

Isi `.env` minimal:

```dotenv
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=perpustakaan
DB_USER=postgres
DB_PASS=postgres
DB_DIALECT=postgres
JWT_SECRET=rahasia-yang-sangat-panjang
JWT_EXPIRES=1d
DENDA_PER_HARI=1000
GEMINI_API_KEY=isi-api-key-gemini
GEMINI_MODEL=gemini-3.5-flash-lite
```

### 2.3. Install & Jalankan

```bash
npm install
npm run seed    # (opsional) isi data awal: admin, anggota, dan buku contoh
npm run dev     # jalankan dengan nodemon (auto-reload)
# atau
npm start
```

Server berjalan di `http://localhost:3000`.

Akun demo hasil `npm run seed`:
- Admin   : `admin@perpus.ac.id` / `admin123`
- Anggota : `anggota@student.ac.id` / `anggota123`

---

## 3. Mendapatkan API Key Gemini (Gratis)

1. Buka <https://aistudio.google.com/apikey>.
2. Login dengan akun Google.
3. Klik **"Create API key"**.
4. Salin API key ke `GEMINI_API_KEY` di file `.env`.

Model gratis yang didukung: `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.8-flash`, dll.
Ubah nilai `GEMINI_MODEL` di `.env` sesuai kebutuhan.

---

## 4. Dokumentasi Endpoint

> Endpoint daftar (`GET /api/buku`, `GET /api/users`, `GET /api/peminjaman`) mendukung paginasi lewat query `page` (default 1) dan `limit` (default 10, maksimal 100). Contoh: `GET /api/buku?page=2&limit=5`.

### 4.1. Autentikasi
| Metode | Endpoint | Akses | Keterangan |
|--------|----------|-------|------------|
| POST | `/api/register` | Publik | Daftar akun anggota |
| POST | `/api/login` | Publik | Login, menghasilkan token JWT |
| POST | `/api/change-password` | Login | Ganti password sendiri |

Contoh register:
```json
POST /api/register
{ "nama": "Budi", "email": "budi@student.ac.id", "password": "rahasia123" }
```

Contoh login:
```json
POST /api/login
{ "email": "budi@student.ac.id", "password": "rahasia123" }
```
Respon: `{ "message": "Login berhasil.", "token": "...", "data": { ... } }`

Gunakan token di header untuk endpoint yang dilindungi:
```
Authorization: Bearer <token>
```

### 4.2. Buku
| Metode | Endpoint | Akses | Keterangan |
|--------|----------|-------|------------|
| GET | `/api/buku` | Publik | Daftar buku (`?q`, `?kategori`, `?tersedia=1`, `?sortBy`, `?order`) |
| GET | `/api/buku/kategori` | Publik | Daftar kategori unik + jumlah buku |
| GET | `/api/buku/populer` | Publik | Buku terpopuler (`?limit`) |
| GET | `/api/buku/:id` | Publik | Detail buku |
| POST | `/api/buku` | Admin | Tambah buku |
| PUT | `/api/buku/:id` | Admin | Ubah buku |
| DELETE | `/api/buku/:id` | Admin | Hapus buku |

### 4.3. Anggota (Users)
| Metode | Endpoint | Akses | Keterangan |
|--------|----------|-------|------------|
| GET | `/api/users` | Admin | Semua pengguna |
| GET | `/api/users/:id` | Admin / sendiri | Detail pengguna |
| PUT | `/api/users/:id` | Admin / sendiri | Ubah data |
| DELETE | `/api/users/:id` | Admin | Hapus pengguna |

### 4.4. Peminjaman
| Metode | Endpoint | Akses | Keterangan |
|--------|----------|-------|------------|
| POST | `/api/peminjaman` | Anggota/Admin | Buat peminjaman |
| GET | `/api/peminjaman` | Anggota/Admin | Daftar peminjaman (anggota hanya miliknya; `?status=...`) |
| GET | `/api/peminjaman/:id` | Anggota/Admin | Detail peminjaman |
| POST | `/api/peminjaman/:id/kembali` | Anggota/Admin | Kembalikan buku |

Contoh buat peminjaman:
```json
POST /api/peminjaman
{
  "lamaHari": 7,
  "items": [
    { "bukuId": 1, "jumlah": 2 },
    { "bukuId": 2, "jumlah": 1 }
  ]
}
```

### 4.5. Chatbot AI (Gemini)
| Metode | Endpoint | Akses | Keterangan |
|--------|----------|-------|------------|
| POST | `/api/chatbot` | Publik | Tanya pustakawan virtual |

### 4.6. Statistik & Health
| Metode | Endpoint | Akses | Keterangan |
|--------|----------|-------|------------|
| GET | `/api/statistik` | Admin | Ringkasan jumlah buku, pengguna, peminjaman |
| GET | `/api/health` | Publik | Status server, uptime, timestamp |

Contoh:
```json
POST /api/chatbot
{ "message": "Apakah ada buku tentang pemrograman web?" }
```
Respon:
```json
{ "reply": "Ya, tersedia buku 'Pemrograman Web dengan Node.js' dengan stok 5." }
```

---

## 5. Alur & Aturan Bisnis

- Validasi input: email harus berformat valid, password minimal 6 karakter, `stok` >= 0, `tahun_terbit` harus tahun valid, dan `lamaHari` bilangan bulat positif.
- Peminjaman default **7 hari** (bisa diubah lewat `lamaHari`).
- Stok buku **berkurang** saat dipinjam dan **bertambah** saat dikembalikan.
- Denda keterlambatan dihitung otomatis: `jumlah_hari_terlambat × DENDA_PER_HARI`.
- `role` `ADMIN` vs `ANGGOTA` membatasi akses endpoint (lihat tabel endpoint).

---

## 6. Frontend Web (public/)

Halaman web disajikan dari folder `public/` (dilayani `express.static` oleh Express):

| Fitur | Keterangan |
|-------|------------|
| Katalog buku | Grid kartu buku (judul, penulis, kategori, stok). |
| Pencarian | Cari judul / penulis / penerbit / ISBN. |
| Filter kategori | Chip kategori dari `/api/buku/kategori`. |
| Login / Daftar | Modal autentikasi (`/api/login`, `/api/register`). |
| Pinjam buku | Tombol "Pinjam" → `POST /api/peminjaman`. |
| Riwayat | Daftar peminjaman + tombol "Kembalikan". |
| Chatbot AI | Widget chat melayang → `POST /api/chatbot`. |

File frontend: `public/index.html`, `public/styles.css`, `public/app.js`.

---

## 7. Deploy ke Vercel

Proyek ini sudah dilengkapi `vercel.json` (membundle folder `public/` dan merutekan semua
request ke `index.js`). Yang perlu disiapkan di **Settings → Environment Variables** Vercel:

| Variabel | Keterangan |
|----------|------------|
| `POSTGRES_URL` | URL PostgreSQL production. Untuk Supabase, pakai **Session pooler** (`aws-1-<region>.pooler.supabase.com:5432`), bukan Direct connection (yang IPv6). |
| `JWT_SECRET` | String rahasia untuk tanda tangan token. |
| `JWT_EXPIRES` | Contoh: `1d`. |
| `GEMINI_API_KEY` | API key Google Gemini (gratis). |
| `GEMINI_MODEL` | Contoh: `gemini-3.5-flash-lite`. |
| `DENDA_PER_HARI` | Contoh: `1000`. |

Catatan: `connectDatabase()` menjalankan `sync({ alter: true })` pada cold start, lalu
**auto-seed** data awal (admin, anggota demo, dan 10 buku contoh) jika database masih kosong.
Jadi kamu **tidak perlu** upload/migrasi database manual — cukup set `POSTGRES_URL`, tabel dan
data akan dibuat otomatis saat pertama kali terhubung. Jika deploy terasa lambat/timeout,
pertimbangkan mengganti `sync` dengan migration di production.
