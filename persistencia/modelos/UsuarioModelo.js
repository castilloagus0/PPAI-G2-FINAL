const { DataTypes } = require("sequelize");

module.exports = (sequelize) => sequelize.define("Usuario", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING, allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false }, // hash scrypt, nunca texto plano
}, { tableName: "usuario", underscored: true, timestamps: false });
