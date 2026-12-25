const db = require('../models');
const { getPagination, paginateResponse } = require('../utils/pagination');

const Peminjaman = db.Peminjaman;
const DetailPeminjaman = db.DetailPeminjaman;
const Buku = db.Buku;

// Denda keterlambatan per hari (Rupiah).
const DENDA_PER_HARI = parseInt(process.env.DENDA_PER_HARI, 10) || 1000;

// Format Date menjadi string YYYY-MM-DD (waktu lokal, untuk kolom DATEONLY).
function toDateOnly(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Selisih hari (positif) antara dua tanggal string YYYY-MM-DD.
function selisihHari(dateFrom, dateTo) {
  const a = new Date(dateFrom);
  const b = new Date(dateTo);
  return Math.ceil((b - a) / (1000 * 60 * 60 * 24));
}

const includeRelasi = [
  {
    model: db.User,
    as: 'user',
    attributes: ['id', 'nama', 'email']
  },
  {
    model: DetailPeminjaman,
    as: 'detailPeminjaman',
    include: [
      {
        model: Buku,
        as: 'buku',
        attributes: ['id', 'judul', 'penulis', 'kategori']
      }
    ]
  }
];

// Buat peminjaman baru (ANGGOTA / ADMIN).
// Body: { items: [{ bukuId, jumlah }], lamaHari }
async function createPeminjaman(req, res) {
  const { items, lamaHari } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      message: 'Minimal satu buku wajib dipilih (items).'
    });
  }

  // Validasi durasi peminjaman (lamaHari): bilangan bulat positif.
  if (lamaHari !== undefined && (!Number.isInteger(lamaHari) || lamaHari <= 0)) {
    return res.status(400).json({
      message: 'lamaHari harus berupa bilangan bulat positif.'
    });
  }

  // Validasi tiap item: wajib memiliki bukuId berupa bilangan bulat.
  for (const item of items) {
    if (!item || !Number.isInteger(item.bukuId)) {
      return res.status(400).json({
        message: 'Setiap item wajib memiliki bukuId berupa bilangan bulat.'
      });
    }
    if (item.jumlah !== undefined && (!Number.isInteger(item.jumlah) || item.jumlah <= 0)) {
      return res.status(400).json({
        message: 'Jumlah pada setiap item harus bilangan bulat positif.'
      });
    }
  }

  const durasi = parseInt(lamaHari, 10) || 7;
  const tanggalPinjam = toDateOnly(new Date());
  const jatuhTempo = new Date();
  jatuhTempo.setDate(jatuhTempo.getDate() + durasi);
  const tanggalJatuhTempo = toDateOnly(jatuhTempo);

  const transaction = await db.sequelize.transaction();
  try {
    // Validasi ketersediaan stok untuk seluruh item.
    for (const item of items) {
      const buku = await Buku.findByPk(item.bukuId, { transaction });
      const jumlah = parseInt(item.jumlah, 10) || 1;

      if (!buku) {
        await transaction.rollback();
        return res.status(404).json({
          message: `Buku dengan id ${item.bukuId} tidak ditemukan.`
        });
      }
      if (buku.stok < jumlah) {
        await transaction.rollback();
        return res.status(400).json({
          message: `Stok buku "${buku.judul}" tidak mencukupi (stok: ${buku.stok}).`
        });
      }
    }

    const peminjaman = await Peminjaman.create(
      {
        userId: req.user.id,
        tanggal_pinjam: tanggalPinjam,
        tanggal_jatuh_tempo: tanggalJatuhTempo,
        status: 'DIPINJAM',
        denda: 0
      },
      { transaction }
    );

    for (const item of items) {
      const jumlah = parseInt(item.jumlah, 10) || 1;

      await DetailPeminjaman.create(
        {
          peminjamanId: peminjaman.id,
          bukuId: item.bukuId,
          jumlah
        },
        { transaction }
      );

      await Buku.decrement('stok', {
        by: jumlah,
        where: { id: item.bukuId },
        transaction
      });
    }

    await transaction.commit();

    const result = await Peminjaman.findByPk(peminjaman.id, {
      include: includeRelasi
    });

    return res.status(201).json(result);
  } catch (error) {
    await transaction.rollback();
    console.error('Error creating peminjaman:', error.message);
    return res.status(500).json({
      error: 'An error occurred while creating peminjaman.'
    });
  }
}

// Ambil semua peminjaman (ADMIN melihat semua, ANGGOTA hanya miliknya).
async function getAllPeminjaman(req, res) {
  try {
    const where = req.user.role === 'ADMIN' ? {} : { userId: req.user.id };
    const allowedStatus = ['DIPINJAM', 'DIKEMBALIKAN', 'TERLAMBAT'];
    if (req.query.status) {
      if (!allowedStatus.includes(req.query.status)) {
        return res.status(400).json({ message: 'Status tidak valid.' });
      }
      where.status = req.query.status;
    }
    const { page, limit, offset } = getPagination(req.query);

    const { rows, count } = await Peminjaman.findAndCountAll({
      where,
      include: includeRelasi,
      order: [['id', 'DESC']],
      limit,
      offset
    });

    res.status(200).json(paginateResponse(rows, count, page, limit));
  } catch (error) {
    console.error('Error retrieving peminjaman:', error.message);
    res.status(500).json({
      error: 'An error occurred while retrieving peminjaman.'
    });
  }
}

// Ambil satu peminjaman (ADMIN atau pemilik).
async function getPeminjamanById(req, res) {
  const { id } = req.params;
  try {
    const peminjaman = await Peminjaman.findByPk(id, {
      include: includeRelasi
    });

    if (!peminjaman) {
      return res.status(404).json({ error: 'Peminjaman not found.' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = peminjaman.userId === req.user.id;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    res.status(200).json(peminjaman);
  } catch (error) {
    console.error('Error retrieving peminjaman:', error.message);
    res.status(500).json({
      error: 'An error occurred while retrieving peminjaman.'
    });
  }
}

// Kembalikan buku: catat tanggal kembali, hitung denda, dan kembalikan stok.
async function kembalikanPeminjaman(req, res) {
  const { id } = req.params;
  try {
    const peminjaman = await Peminjaman.findByPk(id, {
      include: includeRelasi
    });

    if (!peminjaman) {
      return res.status(404).json({ error: 'Peminjaman not found.' });
    }

    if (peminjaman.status !== 'DIPINJAM') {
      return res.status(400).json({
        message: 'Peminjaman ini sudah dikembalikan.'
      });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = peminjaman.userId === req.user.id;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const tanggalKembali = toDateOnly(new Date());
    let denda = 0;
    let terlambat = 0;

    // Hitung denda jika melewati tanggal jatuh tempo.
    const selisih = selisihHari(peminjaman.tanggal_jatuh_tempo, tanggalKembali);
    if (selisih > 0) {
      terlambat = selisih;
      denda = selisih * DENDA_PER_HARI;
    }

    peminjaman.tanggal_kembali = tanggalKembali;
    peminjaman.status = 'DIKEMBALIKAN';
    peminjaman.denda = denda;
    await peminjaman.save();

    // Kembalikan stok buku.
    for (const detail of peminjaman.detailPeminjaman) {
      await Buku.increment('stok', {
        by: detail.jumlah,
        where: { id: detail.bukuId }
      });
    }

    return res.status(200).json({
      message: terlambat > 0
        ? `Buku dikembalikan terlambat ${terlambat} hari.`
        : 'Buku berhasil dikembalikan.',
      denda,
      tanggal_kembali: tanggalKembali,
      peminjaman
    });
  } catch (error) {
    console.error('Error returning peminjaman:', error.message);
    return res.status(500).json({
      error: 'An error occurred while returning peminjaman.'
    });
  }
}

module.exports = {
  createPeminjaman,
  getAllPeminjaman,
  getPeminjamanById,
  kembalikanPeminjaman
};
