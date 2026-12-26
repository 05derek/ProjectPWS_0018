const express = require('express');
const path = require('path');
const connectDatabase = require('./config/db');
const corsMiddleware = require('./middleware/corsMiddleware');
const securityHeaders = require('./middleware/securityHeaders');

const app = express();

// Terima body JSON dan form dari klien.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Aktifkan CORS untuk request lintas origin.
app.use(corsMiddleware);

// Tambahkan header keamanan dasar pada setiap response.
app.use(securityHeaders);

// Logger sederhana: mencatat method, path, status, dan durasi tiap request.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
});

// ---- Frontend statis (public/) ----
// Disajikan SEBELUM inisialisasi database agar halaman web tetap dapat
// dimuat meskipun koneksi database sedang bermasalah.
app.use(express.static(path.join(__dirname, 'public')));

// Health check detail: status, uptime, dan timestamp server (tanpa database).
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Inisialisasi database secara lazy, hanya untuk route /api.
let databaseReady = false;
let databasePromise = null;

async function ensureDatabase(req, res, next) {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    next();
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    databasePromise = null;
    return res.status(503).json({
      message: 'Database belum tersedia. Silakan coba lagi.',
      error: error.message
    });
  }
}

app.use('/api', ensureDatabase);
app.use('/api', require('./routes/api'));

// Handler 404 untuk route API yang tidak dikenali.
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Rute tidak ditemukan.' });
});

// Fallback: untuk request non-API, sajikan halaman index.html.
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler (4 parameter wajib agar dikenali Express sebagai error handler).
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
  });
}

module.exports = app;
