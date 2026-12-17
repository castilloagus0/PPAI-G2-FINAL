const path = require("path");
const { Sequelize } = require("sequelize");

const STORAGE_POR_DEFECTO = path.join(__dirname, "..", "..", "data", "ppai.sqlite");

/**
 * Crea la conexión Sequelize contra SQLite.
 * - storage: ruta del archivo .sqlite, o ":memory:" para una base efímera (tests).
 * Se toma de la variable de entorno DB_STORAGE si no se indica.
 */
function crearConexion({ storage = process.env.DB_STORAGE || STORAGE_POR_DEFECTO, logging = false } = {}) {
  if (storage !== ":memory:") {
    require("fs").mkdirSync(path.dirname(storage), { recursive: true });
  }
  return new Sequelize({ dialect: "sqlite", storage, logging });
}

module.exports = { crearConexion, STORAGE_POR_DEFECTO };
