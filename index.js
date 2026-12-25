const express = require('express');
const connectDatabase = require('./config/db');
const corsMiddleware = require('./middleware/corsMiddleware');

const app = express();

// Terima body JSON dan form dari klien.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Aktifkan CORS untuk request lintas origin.
app.use(corsMiddleware);

// Logger sederhana: mencatat method, path, status, dan durasi tiap request.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
});

// Set header X-Response-Time (dalam milidetik) pada setiap response.
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    res.setHeader('X-Response-Time', `${ms.toFixed(2)}ms`);
  });
  next();
});

// Inisialisasi database secara lazy sebelum request pertama.
let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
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
    return res.status(500).json({ message: 'Database initialization failed.' });
  }
});

// Health check detail: status, uptime, dan timestamp server.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.use('/api', require('./routes/api'));

// Health check sederhana.
app.get('/', (req, res) => {
  res.status(200).json({ message: 'API Sistem Peminjaman Buku Perpustakaan' });
});

// Handler 404 untuk rute yang tidak dikenali.
app.use((req, res) => {
  res.status(404).json({ message: 'Rute tidak ditemukan.' });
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
