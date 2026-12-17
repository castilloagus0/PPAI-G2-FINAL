const { DataTypes } = require("sequelize");

// Las tres tablas de historial (bolsín, remito, documentación) comparten estructura.
module.exports = (sequelize, nombreModelo, tableName) => sequelize.define(nombreModelo, {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  fechaHoraInicio: { type: DataTypes.DATE, allowNull: false },
  fechaHoraFin: { type: DataTypes.DATE, allowNull: true },
}, { tableName, underscored: true, timestamps: false });
