module.exports = (sequelize, DataTypes) => {
  // Tabel jembatan (many-to-many) antara Peminjaman dan Buku.
  const DetailPeminjaman = sequelize.define('DetailPeminjaman', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    peminjamanId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    bukuId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    jumlah: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: { min: 1 }
    }
  });

  DetailPeminjaman.associate = (models) => {
    DetailPeminjaman.belongsTo(models.Peminjaman, {
      foreignKey: 'peminjamanId',
      as: 'peminjaman'
    });

    DetailPeminjaman.belongsTo(models.Buku, {
      foreignKey: 'bukuId',
      as: 'buku'
    });
  };

  return DetailPeminjaman;
};
