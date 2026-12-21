module.exports = (sequelize, DataTypes) => {
  const Peminjaman = sequelize.define('Peminjaman', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    tanggal_pinjam: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    tanggal_jatuh_tempo: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    tanggal_kembali: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'DIPINJAM',
      validate: { isIn: [['DIPINJAM', 'DIKEMBALIKAN', 'TERLAMBAT']] }
    },
    denda: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  });

  Peminjaman.associate = (models) => {
    // Peminjaman dimiliki oleh satu User.
    Peminjaman.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });

    // Satu Peminjaman berisi banyak DetailPeminjaman.
    Peminjaman.hasMany(models.DetailPeminjaman, {
      foreignKey: 'peminjamanId',
      as: 'detailPeminjaman'
    });
  };

  return Peminjaman;
};
