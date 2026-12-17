const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("ComisionMedica", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  codigo: { type: DataTypes.STRING, allowNull: false, unique: true },
  direccion: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  nombre: { type: DataTypes.STRING, allowNull: false },
  telefono: { type: DataTypes.STRING },
}, { tableName: "comision_medica", underscored: true, timestamps: false });
