const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Rol", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  denominacion: { type: DataTypes.STRING, allowNull: false, unique: true },
}, { tableName: "rol", underscored: true, timestamps: false });
