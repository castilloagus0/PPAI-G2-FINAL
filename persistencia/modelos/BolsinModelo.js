const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Bolsin", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  fecha: { type: DataTypes.DATE, allowNull: false },
  numeroPrecinto: { type: DataTypes.STRING, allowNull: false, unique: true },
  numeroBolsin: { type: DataTypes.STRING },
  numeroDerecinto: { type: DataTypes.STRING },
  peso: { type: DataTypes.FLOAT },
}, { tableName: "bolsin", underscored: true, timestamps: false });
