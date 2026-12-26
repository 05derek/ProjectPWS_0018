const db = require('../models');
const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { getPagination, paginateResponse } = require('../utils/pagination');
const { isValidEmail, isValidPassword, isValidRole } = require('../utils/validators');

const User = db.User;

// Ambil semua pengguna (khusus ADMIN).
async function getAllUsers(req, res) {
  try {
    const { q } = req.query;
    const { page, limit, offset } = getPagination(req.query);
    const where = {};
    if (q) {
      where[Op.or] = [
        { nama: { [Op.iLike]: `%${q}%` } },
        { email: { [Op.iLike]: `%${q}%` } }
      ];
    }
    const { rows, count } = await User.findAndCountAll({
      where,
      attributes: ['id', 'nama', 'email', 'role'],
      order: [['id', 'ASC']],
      limit,
      offset
    });
    res.status(200).json(paginateResponse(rows, count, page, limit));
  } catch (error) {
    console.error('Error retrieving users:', error.message);
    res.status(500).json({ error: 'An error occurred while retrieving users.' });
  }
}

// Ambil satu pengguna (ADMIN atau pemilik akun).
async function getUserById(req, res) {
  const { id } = req.params;
  try {
    const user = await User.findByPk(id, {
      attributes: ['id', 'nama', 'email', 'role']
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isSelf = req.user.id === Number(id);
    if (!isAdmin && !isSelf) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    res.status(200).json(user);
  } catch (error) {
    console.error('Error retrieving user:', error.message);
    res.status(500).json({ error: 'An error occurred while retrieving user.' });
  }
}

// Perbarui pengguna (ADMIN penuh, pemilik hanya nama/password).
async function updateUser(req, res) {
  const { id } = req.params;
  try {
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isSelf = req.user.id === Number(id);
    if (!isAdmin && !isSelf) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const { nama, email, password, role } = req.body;

    if (email !== undefined && !isValidEmail(email)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }
    if (password !== undefined && !isValidPassword(password)) {
      return res.status(400).json({ message: 'Password minimal 6 karakter.' });
    }
    if (role !== undefined && !isValidRole(role)) {
      return res.status(400).json({ message: 'Role harus ADMIN atau ANGGOTA.' });
    }

    if (nama) user.nama = nama;
    if (password) user.password = await bcrypt.hash(password, 10);

    // Hanya admin yang boleh mengubah email dan role.
    if (isAdmin) {
      if (email) user.email = email;
      if (role) user.role = role;
    }

    await user.save();

    return res.status(200).json({
      message: 'User updated successfully.',
      data: { id: user.id, nama: user.nama, email: user.email, role: user.role }
    });
  } catch (error) {
    console.error('Error updating user:', error.message);
    res.status(500).json({ error: 'An error occurred while updating user.' });
  }
}

// Hapus pengguna (khusus ADMIN).
async function deleteUser(req, res) {
  const { id } = req.params;
  try {
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    await user.destroy();
    res.status(200).json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Error deleting user:', error.message);
    res.status(500).json({ error: 'An error occurred while deleting user.' });
  }
}

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
