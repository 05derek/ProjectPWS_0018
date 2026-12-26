const db = require('../models');

// Menghubungkan dan menyinkronkan skema database dengan model Sequelize.
async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database connection has been established successfully.');

    await db.sequelize.sync({ alter: true });
    console.log('Database synchronized successfully.');
    return true;
  } catch (error) {
    console.error('Unable to connect to the database:', error.message);
    // Jangan mematikan proses (penting untuk lingkungan serverless seperti Vercel).
    throw error;
  }
}

module.exports = connectDatabase;
