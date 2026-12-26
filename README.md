# Sistem Peminjaman Buku Perpustakaan (REST API + Frontend)

Project Express.js dan Sequelize dengan fitur peminjaman buku, autentikasi JWT, chatbot AI Gemini, serta frontend web statis.

## Menjalankan di lokal

1. Clone repo ini dan buka foldernya di VS Code.
2. Jalankan `npm install` (atau `npm ci`).
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL, JWT, dan Gemini sendiri. Pastikan database PostgreSQL sudah dibuat.
   Jika memperbarui project lama, gunakan `.env` milik Anda yang sudah ada.
4. Jalankan `npm run dev` (atau `npm start`).
5. Buka http://localhost:3000 untuk frontend web, atau http://localhost:3000/api/health untuk cek status API.

## Pengujian melalui Web UI

1. Buka http://localhost:3000 — katalog buku langsung tampil dari `GET /api/buku`.
2. Klik **Daftar** untuk membuat akun anggota, atau **Masuk** dengan akun demo:
   - Admin : `admin@perpus.ac.id` / `admin123`
   - Anggota : `anggota@student.ac.id` / `anggota123`
3. Setelah login, klik **Pinjam** pada kartu buku untuk membuat peminjaman.
4. Klik **Riwayat** untuk melihat daftar peminjaman, lalu **Kembalikan** untuk mengembalikan buku (denda keterlambatan dihitung otomatis).
5. Klik ikon 💬 untuk bertanya ke chatbot AI.

Pengujian langsung via API:

```json
POST /api/register
{ "nama": "Budi", "email": "budi@student.ac.id", "password": "rahasia123" }
```

```json
POST /api/peminjaman
{ "lamaHari": 7, "items": [ { "bukuId": 1, "jumlah": 1 } ] }
```

## Deployment Vercel

Gunakan project Vercel yang sudah ada, commit/push perubahan ke GitHub, lalu redeploy. Pastikan environment variables di Vercel terisi: `POSTGRES_URL` (Supabase **Session pooler**, port 5432), `JWT_SECRET`, `JWT_EXPIRES`, `GEMINI_API_KEY`, `GEMINI_MODEL`, dan `DENDA_PER_HARI`. Express app tetap diekspor melalui `module.exports = app`. Frontend statis disajikan dari folder `public/`. Saat pertama kali terhubung, `sync({ alter: true })` + **auto-seed** otomatis membuat tabel dan data awal (admin, anggota, dan 10 buku contoh). Akses `https://DOMAIN-VERCEL-ANDA`.

## Requirement

- `models/`: User, Buku, Peminjaman, dan DetailPeminjaman lengkap dengan relasinya.
- `controller/`: auth, user, buku, peminjaman, chatbot, dan statistik.
- `middleware/`: authMiddleware (JWT), roleMiddleware (ADMIN/ANGGOTA), corsMiddleware, dan securityHeaders.
- `routes/api.js`: seluruh endpoint (auth, buku, users, peminjaman, chatbot, statistik).
- `utils/`: pagination, validators, date — masing-masing disertai unit test.
- `seeders/seedData.js`: data awal + helper auto-seed idempotent.
- `public/`: frontend web (`index.html`, `styles.css`, `app.js`).
- `vercel.json`: konfigurasi deploy Vercel (bundle `public/` + route ke `index.js`).
- `.env.example`: contoh konfigurasi tanpa credential asli.
- `utils/*.test.js`: unit test helper. Jalankan `npm test`.

## Batas pengujian

Unit test (`node --test`) memeriksa helper paginasi, validasi, dan tanggal (total 11 test). Tidak menguji database sebenarnya, login dengan credential asli, render browser/CDN, atau deployment Vercel langsung. Folder node_modules, .git, dan file .env asli sengaja tidak disertakan. Jangan mengunggah credential ke GitHub.
