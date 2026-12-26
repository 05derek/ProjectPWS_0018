const db = require('../models');
const { seedIfEmpty } = require('../seeders/seedData');

// Menghubungkan dan menyinkronkan skema database dengan model Sequelize.
// Setelah sinkronisasi, mengisi data awal secara otomatis jika database masih kosong.
async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database connection has been established successfully.');

    await db.sequelize.sync({ alter: true });
    console.log('Database synchronized successfully.');

    try {
      await seedIfEmpty(db);
    } catch (seedError) {
      // Auto-seed boleh gagal (misal race antar cold start) tanpa mematikan aplikasi.
      console.warn('Auto-seed dilewati:', seedError.message);
    }

    return true;
  } catch (error) {
    console.error('Unable to connect to the database:', error.message);
    // Jangan mematikan proses (penting untuk lingkungan serverless seperti Vercel).
    throw error;
  }
}

module.exports = connectDatabase;
