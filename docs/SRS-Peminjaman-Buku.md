# SRS Singkat — Sistem Peminjaman Buku Perpustakaan

> Dokumen ini adalah **SRS singkat** yang hanya memuat **ERD** dan **Use Case** sesuai permintaan.
> Teknologi implementasi: REST API dengan Node.js (Express), Sequelize, PostgreSQL, JWT, dan Chatbot AI Google Gemini (gratis).

---

## 1. Deskripsi Singkat Sistem

Sistem Peminjaman Buku Perpustakaan adalah aplikasi backend (REST API) untuk mengelola data
buku, anggota, dan transaksi peminjaman/pengembalian buku. Terdapat dua aktor utama:

- **Admin / Petugas**: mengelola buku dan anggota, serta memproses peminjaman dan pengembalian.
- **Anggota / Mahasiswa**: mendaftar, melihat katalog buku, meminjam, melihat riwayat, dan mengembalikan buku.
- Fitur tambahan: **Chatbot AI (Gemini)** sebagai pustakawan virtual untuk menjawab pertanyaan pengguna.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o{ PEMINJAMAN : "melakukan"
    PEMINJAMAN ||--o{ DETAIL_PEMINJAMAN : "berisi"
    BUKU ||--o{ DETAIL_PEMINJAMAN : "dipinjam"

    USER {
        int id PK
        varchar nama
        varchar email UK
        varchar password
        varchar role
    }

    BUKU {
        int id PK
        varchar judul
        varchar penulis
        varchar penerbit
        int tahun_terbit
        varchar isbn UK
        varchar kategori
        int stok
    }

    PEMINJAMAN {
        int id PK
        int userId FK
        date tanggal_pinjam
        date tanggal_jatuh_tempo
        date tanggal_kembali
        varchar status
        int denda
    }

    DETAIL_PEMINJAMAN {
        int id PK
        int peminjamanId FK
        int bukuId FK
        int jumlah
    }
```

### 2.1. Daftar Entitas dan Atribut

| Entitas              | Atribut | Tipe | Keterangan |
|----------------------|---------|------|------------|
| **USER**             | id | int | Primary key, auto increment |
|                      | nama | varchar | Nama lengkap |
|                      | email | varchar | Unique, untuk login |
|                      | password | varchar | Ter-hash (bcrypt) |
|                      | role | varchar | `ADMIN` atau `ANGGOTA` |
| **BUKU**             | id | int | Primary key, auto increment |
|                      | judul | varchar | Judul buku |
|                      | penulis | varchar | Nama penulis |
|                      | penerbit | varchar | Nama penerbit |
|                      | tahun_terbit | int | Tahun terbit |
|                      | isbn | varchar | Unique |
|                      | kategori | varchar | Kategori buku |
|                      | stok | int | Jumlah eksemplar tersedia |
| **PEMINJAMAN**       | id | int | Primary key, auto increment |
|                      | userId | int | Foreign key ke USER |
|                      | tanggal_pinjam | date | Tanggal peminjaman |
|                      | tanggal_jatuh_tempo | date | Batas pengembalian |
|                      | tanggal_kembali | date | Tanggal pengembalian (nullable) |
|                      | status | varchar | `DIPINJAM` / `DIKEMBALIKAN` / `TERLAMBAT` |
|                      | denda | int | Denda keterlambatan (Rupiah) |
| **DETAIL_PEMINJAMAN**| id | int | Primary key, auto increment |
|                      | peminjamanId | int | Foreign key ke PEMINJAMAN |
|                      | bukuId | int | Foreign key ke BUKU |
|                      | jumlah | int | Jumlah eksemplar buku dipinjam |

### 2.2. Relasi Antar Entitas

| Relasi | Kardinalitas | Keterangan |
|--------|--------------|------------|
| USER → PEMINJAMAN | 1 : N | Satu pengguna dapat melakukan banyak peminjaman. |
| PEMINJAMAN → DETAIL_PEMINJAMAN | 1 : N | Satu peminjaman dapat berisi banyak item buku. |
| BUKU → DETAIL_PEMINJAMAN | 1 : N | Satu buku dapat dipinjam di banyak transaksi. |
| PEMINJAMAN ↔ BUKU | N : M | Relasi many-to-many dijembatani oleh DETAIL_PEMINJAMAN. |

---

## 3. Use Case

### 3.1. Diagram Use Case

```mermaid
flowchart LR
    Admin([Admin / Petugas])
    Anggota([Anggota / Mahasiswa])

    Login((Login))
    Register((Register))
    KelolaBuku((Kelola Buku))
    KelolaAnggota((Kelola Anggota))
    Pinjam((Pinjam Buku))
    LihatRiwayat((Lihat Riwayat Peminjaman))
    Kembalikan((Kembalikan Buku))
    CekDenda((Cek Denda))
    Chatbot((Chatbot AI))

    Admin --> Login
    Admin --> KelolaBuku
    Admin --> KelolaAnggota
    Admin --> Pinjam
    Admin --> Kembalikan
    Anggota --> Register
    Anggota --> Login
    Anggota --> Pinjam
    Anggota --> LihatRiwayat
    Anggota --> Kembalikan
    Anggota --> CekDenda
    Anggota --> Chatbot
```

### 3.2. Aktor

| Aktor | Deskripsi |
|-------|-----------|
| **Admin / Petugas** | Mengelola master data (buku, anggota) dan memproses transaksi perpustakaan. |
| **Anggota / Mahasiswa** | Memanfaatkan layanan peminjaman dan melihat katalog/riwayat pribadi. |

### 3.3. Daftar Use Case

| No | Use Case | Aktor | Deskripsi Singkat |
|----|----------|-------|-------------------|
| UC-01 | Register | Anggota | Mendaftarkan akun baru (otomatis menjadi ANGGOTA). |
| UC-02 | Login | Admin, Anggota | Masuk sistem dan memperoleh token JWT. |
| UC-03 | Kelola Buku | Admin | Menambah, melihat, mengubah, dan menghapus data buku. |
| UC-04 | Kelola Anggota | Admin | Melihat, mengubah, dan menghapus data anggota. |
| UC-05 | Lihat Katalog Buku | Anggota | Mencari dan melihat daftar buku yang tersedia. |
| UC-06 | Pinjam Buku | Anggota, Admin | Membuat transaksi peminjaman satu/beberapa buku. |
| UC-07 | Lihat Riwayat Peminjaman | Anggota | Melihat daftar peminjaman miliknya. |
| UC-08 | Kembalikan Buku | Anggota, Admin | Mencatat pengembalian dan menghitung denda. |
| UC-09 | Cek Denda | Anggota | Melihat denda keterlambatan pada riwayat peminjaman. |
| UC-10 | Chatbot AI | Anggota | Bertanya kepada pustakawan virtual (Gemini). |

### 3.4. Skenario Use Case Utama

**UC-06 — Pinjam Buku**
1. Anggota login dan memperoleh token.
2. Anggota memilih satu atau lebih buku beserta jumlahnya.
3. Sistem memvalidasi ketersediaan stok.
4. Sistem membuat transaksi peminjaman dengan tanggal jatuh tempo (default 7 hari).
5. Sistem mengurangi stok buku.
6. Sistem menampilkan detail peminjaman.

**UC-08 — Kembalikan Buku**
1. Anggota/Admin mengirim permintaan pengembalian pada transaksi tertentu.
2. Sistem mencatat tanggal pengembalian.
3. Sistem menghitung denda jika melewati tanggal jatuh tempo (denda per hari).
4. Sistem menambah kembali stok buku.
5. Sistem menampilkan hasil pengembalian beserta denda.

---

## 4. Pemetaan Use Case ke Endpoint API

| Use Case | Metode & Endpoint |
|----------|-------------------|
| UC-01 Register | `POST /api/register` |
| UC-02 Login | `POST /api/login` |
| UC-03 Kelola Buku | `GET/POST/PUT/DELETE /api/buku` |
| UC-04 Kelola Anggota | `GET/PUT/DELETE /api/users` |
| UC-05 Lihat Katalog | `GET /api/buku` |
| UC-06 Pinjam Buku | `POST /api/peminjaman` |
| UC-07 Riwayat | `GET /api/peminjaman` |
| UC-08 Kembalikan | `POST /api/peminjaman/:id/kembali` |
| UC-09 Cek Denda | `GET /api/peminjaman/:id` |
| UC-10 Chatbot AI | `POST /api/chatbot` |
