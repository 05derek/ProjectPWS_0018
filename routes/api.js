const express = require('express');
const router = express.Router();

const authController = require('../controller/authController');
const userController = require('../controller/userController');
const bukuController = require('../controller/bukuController');
const peminjamanController = require('../controller/peminjamanController');
const chatbotController = require('../controller/chatbotController');
const statistikController = require('../controller/statistikController');

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// --- Autentikasi (publik) ---
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/change-password', authMiddleware, authController.changePassword);

// --- Buku ---
router.get('/buku', bukuController.getAllBuku); // publik
router.get('/buku/kategori', bukuController.getKategori); // publik
router.get('/buku/populer', bukuController.getBukuPopuler); // publik
router.get('/buku/:id', bukuController.getBukuById); // publik
router.post('/buku', authMiddleware, roleMiddleware('ADMIN'), bukuController.createBuku);
router.put('/buku/:id', authMiddleware, roleMiddleware('ADMIN'), bukuController.updateBuku);
router.delete('/buku/:id', authMiddleware, roleMiddleware('ADMIN'), bukuController.deleteBuku);

// --- Pengguna / Anggota ---
router.get('/users', authMiddleware, roleMiddleware('ADMIN'), userController.getAllUsers);
router.get('/users/:id', authMiddleware, userController.getUserById);
router.put('/users/:id', authMiddleware, userController.updateUser);
router.delete('/users/:id', authMiddleware, roleMiddleware('ADMIN'), userController.deleteUser);

// --- Peminjaman ---
router.post('/peminjaman', authMiddleware, peminjamanController.createPeminjaman);
router.get('/peminjaman', authMiddleware, peminjamanController.getAllPeminjaman);
router.get('/peminjaman/:id', authMiddleware, peminjamanController.getPeminjamanById);
router.post('/peminjaman/:id/kembali', authMiddleware, peminjamanController.kembalikanPeminjaman);

// --- Chatbot AI (Gemini) ---
router.post('/chatbot', chatbotController.chat);

// --- Statistik (dashboard, khusus ADMIN) ---
router.get('/statistik', authMiddleware, roleMiddleware('ADMIN'), statistikController.getStatistik);

module.exports = router;
