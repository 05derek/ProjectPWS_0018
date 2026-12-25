const db = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const { isValidEmail, isValidPassword } = require('../utils/validators');

const User = db.User;

// Registrasi pengguna baru (selalu menjadi ANGGOTA).
async function register(req, res) {
  try {
    const { nama, email, password } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({
        message: 'Nama, email, dan password wajib diisi.'
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({ message: 'Password minimal 6 karakter.' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      nama,
      email,
      password: hashedPassword,
      role: 'ANGGOTA'
    });

    return res.status(201).json({
      message: 'Registrasi berhasil.',
      data: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Login pengguna dan mengembalikan token JWT.
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi.' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Format email tidak valid.' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES }
    );

    return res.status(200).json({
      message: 'Login berhasil.',
      token,
      data: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

// Ganti password pengguna yang sedang login.
async function changePassword(req, res) {
  try {
    const { passwordLama, passwordBaru } = req.body;

    if (!passwordLama || !passwordBaru) {
      return res.status(400).json({ message: 'Password lama dan baru wajib diisi.' });
    }

    if (!isValidPassword(passwordBaru)) {
      return res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(passwordLama, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Password lama salah.' });
    }

    user.password = await bcrypt.hash(passwordBaru, 10);
    await user.save();

    return res.status(200).json({ message: 'Password berhasil diubah.' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

module.exports = { register, login, changePassword };
