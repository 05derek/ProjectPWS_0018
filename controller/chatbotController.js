const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('../models');

// Instruksi sistem agar chatbot berperan sebagai pustakawan virtual.
const SYSTEM_PROMPT = `Kamu adalah pustakawan virtual untuk Sistem Peminjaman Buku Perpustakaan.
Tugasmu membantu pengguna dengan ramah menggunakan Bahasa Indonesia.
Kamu bisa menjawab pertanyaan tentang:
- Buku yang tersedia (judul, penulis, kategori, stok).
- Cara meminjam dan mengembalikan buku.
- Aturan denda keterlambatan.
Jawablah secara singkat, jelas, dan sopan. Jika tidak tahu, katakan dengan jujur.`;

// Endpoint chatbot AI (Google Gemini gratis).
async function chat(req, res) {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Pesan (message) wajib diisi.' });
    }
    if (message.length > 500) {
      return res.status(400).json({ message: 'Pesan maksimal 500 karakter.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        message: 'GEMINI_API_KEY belum diatur di file .env.'
      });
    }

    // Ambil daftar buku sebagai konteks untuk chatbot.
    const buku = await db.Buku.findAll({
      attributes: ['judul', 'penulis', 'kategori', 'stok']
    });

    const daftarBuku = buku
      .map((b) => {
        const penulis = b.penulis || 'penulis tidak diketahui';
        const kategori = b.kategori || 'umum';
        return `- ${b.judul} | ${penulis} | ${kategori} | stok: ${b.stok}`;
      })
      .join('\n');

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
    });

    const prompt = `${SYSTEM_PROMPT}

Daftar buku yang tersedia di perpustakaan saat ini:
${daftarBuku || '(belum ada buku)'}

Pertanyaan pengguna: ${message}`;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    return res.status(200).json({ reply });
  } catch (error) {
    console.error('Chatbot error:', error.message);
    return res.status(500).json({
      message: 'Terjadi kesalahan pada chatbot.',
      error: error.message
    });
  }
}

module.exports = { chat };
