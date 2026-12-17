const { DataTypes } = require("sequelize");

// Una sola tabla para los estados de todos los ámbitos (Bolsin, Remito, Documentacion).
// Los estados del patrón State se guardan por nombre y se rehidratan como su subclase.
module.exports = (sequelize) => sequelize.define("Estado", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  ambito: { type: DataTypes.STRING, allowNull: false },
  nombre: { type: DataTypes.STRING, allowNull: false },
  descripcion: { type: DataTypes.STRING },
}, {
  tableName: "estado", underscored: true, timestamps: false,
  indexes: [{ unique: true, fields: ["ambito", "nombre"] }],
});
