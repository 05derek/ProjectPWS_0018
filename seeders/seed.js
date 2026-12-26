// Skrip untuk mengisi data awal (admin, anggota demo, dan buku contoh).
// Jalankan dengan: npm run seed
require('dotenv').config();
const db = require('../models');
const { seedIfEmpty } = require('./seedData');

async function seed() {
  try {
    await db.sequelize.authenticate();
    await db.sequelize.sync({ alter: true });
    console.log('Database terhubung dan tersinkronisasi.');

    await seedIfEmpty(db);

    console.log('Seeding selesai.');
  } catch (error) {
    console.error('Seeding gagal:', error.message);
  } finally {
    await db.sequelize.close();
  }
}

seed();
