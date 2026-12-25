const db = require('../models');

// Ringkasan statistik dashboard: jumlah buku, pengguna, peminjaman, dan total denda.
async function getStatistik(req, res) {
  try {
    const totalBuku = await db.Buku.count();
    const totalUsers = await db.User.count();
    const totalPeminjaman = await db.Peminjaman.count();
    const peminjamanAktif = await db.Peminjaman.count({ where: { status: 'DIPINJAM' } });
    const totalDenda = await db.Peminjaman.sum('denda');

    res.status(200).json({
      buku: totalBuku,
      users: totalUsers,
      peminjaman: totalPeminjaman,
      peminjamanAktif,
      totalDenda: totalDenda || 0
    });
  } catch (error) {
    console.error('Error retrieving statistik:', error.message);
    res.status(500).json({ error: 'An error occurred while retrieving statistik.' });
  }
}

module.exports = { getStatistik };
