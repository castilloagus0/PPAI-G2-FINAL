const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Remito", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  fecha: { type: DataTypes.DATE, allowNull: false },
  numero: { type: DataTypes.STRING, allowNull: false, unique: true },
  remito: { type: DataTypes.STRING },
}, { tableName: "remito", underscored: true, timestamps: false });
