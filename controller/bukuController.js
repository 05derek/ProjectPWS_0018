const db = require('../models');
const { Op, fn, col } = require('sequelize');
const { getPagination, paginateResponse } = require('../utils/pagination');

const Buku = db.Buku;

// Ambil semua buku (publik) dengan filter pencarian opsional.
// Contoh: GET /api/buku?q=web&kategori=Teknologi
async function getAllBuku(req, res) {
  try {
    const { q, kategori } = req.query;
    const { page, limit, offset } = getPagination(req.query);
    const allowedSort = ['judul', 'penulis', 'tahun_terbit', 'stok', 'kategori', 'isbn'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'judul';
    const sortOrder = String(req.query.order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    const where = {};

    if (q) {
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${q}%` } },
        { penulis: { [Op.iLike]: `%${q}%` } },
        { penerbit: { [Op.iLike]: `%${q}%` } },
        { isbn: { [Op.iLike]: `%${q}%` } }
      ];
    }
    if (kategori) {
      where.kategori = { [Op.iLike]: `%${kategori}%` };
    }
    if (req.query.tersedia === '1' || req.query.tersedia === 'true') {
      where.stok = { [Op.gt]: 0 };
    }

    const { rows, count } = await Buku.findAndCountAll({
      where,
      order: [[sortBy, sortOrder]],
      limit,
      offset
    });
    res.status(200).json(paginateResponse(rows, count, page, limit));
  } catch (error) {
    console.error('Error retrieving buku:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil buku.' });
  }
}

// Ambil satu buku berdasarkan id (publik).
async function getBukuById(req, res) {
  const { id } = req.params;
  try {
    const buku = await Buku.findByPk(id);
    if (!buku) {
      return res.status(404).json({ error: 'Buku tidak ditemukan.' });
    }
    res.status(200).json(buku);
  } catch (error) {
    console.error('Error retrieving buku:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil buku.' });
  }
}

// Tambah buku baru (khusus ADMIN).
async function createBuku(req, res) {
  const { judul, penulis, penerbit, tahun_terbit, isbn, kategori, stok } = req.body;
  try {
    if (!judul) {
      return res.status(400).json({ message: 'Judul buku wajib diisi.' });
    }

    if (stok !== undefined && (!Number.isInteger(stok) || stok < 0)) {
      return res.status(400).json({ message: 'Stok harus berupa bilangan bulat >= 0.' });
    }

    const tahunSekarang = new Date().getFullYear();
    if (tahun_terbit !== undefined && (!Number.isInteger(tahun_terbit) || tahun_terbit < 1000 || tahun_terbit > tahunSekarang)) {
      return res.status(400).json({ message: 'Tahun terbit tidak valid.' });
    }

    const newBuku = await Buku.create({
      judul,
      penulis,
      penerbit,
      tahun_terbit,
      isbn,
      kategori,
      stok: stok !== undefined ? stok : 1
    });

    res.status(201).json(newBuku);
  } catch (error) {
    console.error('Error creating buku:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat membuat buku.' });
  }
}

// Perbarui buku (khusus ADMIN).
async function updateBuku(req, res) {
  const { id } = req.params;
  const { judul, penulis, penerbit, tahun_terbit, isbn, kategori, stok } = req.body;

  try {
    const buku = await Buku.findByPk(id);
    if (!buku) {
      return res.status(404).json({ error: 'Buku tidak ditemukan.' });
    }

    if (stok !== undefined && (!Number.isInteger(stok) || stok < 0)) {
      return res.status(400).json({ message: 'Stok harus berupa bilangan bulat >= 0.' });
    }

    const tahunSekarang = new Date().getFullYear();
    if (tahun_terbit !== undefined && (!Number.isInteger(tahun_terbit) || tahun_terbit < 1000 || tahun_terbit > tahunSekarang)) {
      return res.status(400).json({ message: 'Tahun terbit tidak valid.' });
    }

    if (judul !== undefined) buku.judul = judul;
    if (penulis !== undefined) buku.penulis = penulis;
    if (penerbit !== undefined) buku.penerbit = penerbit;
    if (tahun_terbit !== undefined) buku.tahun_terbit = tahun_terbit;
    if (isbn !== undefined) buku.isbn = isbn;
    if (kategori !== undefined) buku.kategori = kategori;
    if (stok !== undefined) buku.stok = stok;

    await buku.save();
    res.status(200).json(buku);
  } catch (error) {
    console.error('Error updating buku:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat memperbarui buku.' });
  }
}

// Hapus buku (khusus ADMIN).
async function deleteBuku(req, res) {
  const { id } = req.params;
  try {
    const buku = await Buku.findByPk(id);
    if (!buku) {
      return res.status(404).json({ error: 'Buku tidak ditemukan.' });
    }

    await buku.destroy();
    res.status(200).json({ message: 'Buku berhasil dihapus.' });
  } catch (error) {
    console.error('Error deleting buku:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat menghapus buku.' });
  }
}

// Ambil daftar kategori unik beserta jumlah bukunya (publik).
async function getKategori(req, res) {
  try {
    const kategori = await Buku.findAll({
      attributes: ['kategori', [fn('COUNT', col('kategori')), 'jumlah']],
      group: ['kategori'],
      order: [['kategori', 'ASC']]
    });
    res.status(200).json(kategori);
  } catch (error) {
    console.error('Error retrieving kategori:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil kategori.' });
  }
}

// Ambil daftar buku terpopuler berdasarkan total jumlah dipinjam (publik).
async function getBukuPopuler(req, res) {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 5, 20);

    const populer = await db.DetailPeminjaman.findAll({
      attributes: ['bukuId', [fn('SUM', col('jumlah')), 'totalDipinjam']],
      group: ['bukuId'],
      order: [[fn('SUM', col('jumlah')), 'DESC']],
      limit,
      raw: true
    });

    const bukuIds = populer.map((p) => p.bukuId);
    const bukuMap = {};
    if (bukuIds.length > 0) {
      const daftarBuku = await Buku.findAll({
        where: { id: bukuIds },
        attributes: ['id', 'judul', 'penulis', 'kategori', 'stok']
      });
      daftarBuku.forEach((b) => {
        bukuMap[b.id] = b;
      });
    }

    const result = populer.map((p) => ({
      bukuId: p.bukuId,
      totalDipinjam: Number(p.totalDipinjam),
      buku: bukuMap[p.bukuId] || null
    }));

    res.status(200).json(result);
  } catch (error) {
    console.error('Error retrieving buku populer:', error.message);
    res.status(500).json({ error: 'Terjadi kesalahan saat mengambil buku populer.' });
  }
}

module.exports = {
  getAllBuku,
  getBukuById,
  createBuku,
  updateBuku,
  deleteBuku,
  getKategori,
  getBukuPopuler
};
