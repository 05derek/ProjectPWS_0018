module.exports = (sequelize, DataTypes) => {
  const Buku = sequelize.define('Buku', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    judul: {
      type: DataTypes.STRING,
      allowNull: false
    },
    penulis: {
      type: DataTypes.STRING,
      allowNull: true
    },
    penerbit: {
      type: DataTypes.STRING,
      allowNull: true
    },
    tahun_terbit: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    isbn: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    kategori: {
      type: DataTypes.STRING,
      allowNull: true
    },
    stok: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: { min: 0 }
    }
  });

  Buku.associate = (models) => {
    // Satu Buku bisa muncul di banyak DetailPeminjaman.
    Buku.hasMany(models.DetailPeminjaman, {
      foreignKey: 'bukuId',
      as: 'detailPeminjaman'
    });
  };

  return Buku;
};
