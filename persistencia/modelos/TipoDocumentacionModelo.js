const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("TipoDocumentacion", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING, allowNull: false, unique: true },
  descripcion: { type: DataTypes.STRING },
}, { tableName: "tipo_documentacion", underscored: true, timestamps: false });
