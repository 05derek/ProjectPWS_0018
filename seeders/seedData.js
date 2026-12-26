// Data awal (admin, anggota demo, buku contoh) + helper auto-seed yang idempotent.
// Dipakai oleh config/db.js (auto-seed saat aplikasi boot) dan seeders/seed.js (manual).

const bcrypt = require('bcrypt');

const BUKU_CONTOH = [
  { judul: 'Pemrograman Web dengan Node.js', penulis: 'Budi Raharjo', penerbit: 'Informatika', tahun_terbit: 2021, isbn: '978-602-6232-01', kategori: 'Teknologi', stok: 5 },
  { judul: 'Dasar-Dasar Basis Data', penulis: 'Fathansyah', penerbit: 'Informatika', tahun_terbit: 2019, isbn: '978-602-6232-02', kategori: 'Teknologi', stok: 3 },
  { judul: 'Struktur Data dan Algoritma', penulis: 'Rosa A.S.', penerbit: 'Modula', tahun_terbit: 2020, isbn: '978-602-8759-03', kategori: 'Teknologi', stok: 4 },
  { judul: 'Pemrograman Java', penulis: 'Budi Raharjo', penerbit: 'Informatika', tahun_terbit: 2018, isbn: '978-602-8759-04', kategori: 'Teknologi', stok: 2 },
  { judul: 'Kalkulus Dasar', penulis: 'K. Martono', penerbit: 'Erlangga', tahun_terbit: 2017, isbn: '978-602-298-05', kategori: 'Matematika', stok: 6 },
  { judul: 'Fisika Dasar', penulis: 'Halliday', penerbit: 'Erlangga', tahun_terbit: 2016, isbn: '978-602-298-06', kategori: 'Sains', stok: 5 },
  { judul: 'Kecerdasan Buatan', penulis: 'Sri Kusumadewi', penerbit: 'Graha Ilmu', tahun_terbit: 2020, isbn: '978-602-298-07', kategori: 'Teknologi', stok: 4 },
  { judul: 'Jaringan Komputer', penulis: 'Andrew S. Tanenbaum', penerbit: 'Erlangga', tahun_terbit: 2019, isbn: '978-602-298-08', kategori: 'Teknologi', stok: 3 },
  { judul: 'Aljabar Linear', penulis: 'Howard Anton', penerbit: 'Erlangga', tahun_terbit: 2018, isbn: '978-602-298-09', kategori: 'Matematika', stok: 4 },
  { judul: 'Kimia Dasar', penulis: 'Raymond Chang', penerbit: 'Erlangga', tahun_terbit: 2017, isbn: '978-602-298-10', kategori: 'Sains', stok: 3 }
];

// Mengisi data awal hanya jika belum ada (idempotent, aman dipanggil berulang).
async function seedIfEmpty(db, log = console.log) {
  const admin = await db.User.findOne({ where: { email: 'admin@perpus.ac.id' } });
  if (!admin) {
    await db.User.create({
      nama: 'Admin Perpustakaan',
      email: 'admin@perpus.ac.id',
      password: await bcrypt.hash('admin123', 10),
      role: 'ADMIN'
    });
    log('Auto-seed: admin dibuat -> admin@perpus.ac.id / admin123');
  }

  const anggota = await db.User.findOne({ where: { email: 'anggota@student.ac.id' } });
  if (!anggota) {
    await db.User.create({
      nama: 'Anggota Demo',
      email: 'anggota@student.ac.id',
      password: await bcrypt.hash('anggota123', 10),
      role: 'ANGGOTA'
    });
    log('Auto-seed: anggota dibuat -> anggota@student.ac.id / anggota123');
  }

  const jumlahBuku = await db.Buku.count();
  if (jumlahBuku === 0) {
    await db.Buku.bulkCreate(BUKU_CONTOH);
    log('Auto-seed: data buku contoh dibuat.');
  }
}

module.exports = { BUKU_CONTOH, seedIfEmpty };
