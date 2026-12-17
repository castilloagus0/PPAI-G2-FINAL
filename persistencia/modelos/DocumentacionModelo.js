const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Documentacion", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  asunto: { type: DataTypes.STRING },
  fechaBase: { type: DataTypes.DATE, allowNull: false },
  numero: { type: DataTypes.STRING, allowNull: false, unique: true },
}, { tableName: "documentacion", underscored: true, timestamps: false });
