const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Empleado", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  legajo: { type: DataTypes.STRING, allowNull: false, unique: true },
  apellido: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  nombre: { type: DataTypes.STRING, allowNull: false },
}, { tableName: "empleado", underscored: true, timestamps: false });
