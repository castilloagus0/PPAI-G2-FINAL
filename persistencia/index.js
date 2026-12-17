const { crearConexion } = require("./config/database");
const definirModelos = require("./modelos");
const crearMappers = require("./mappers");
const ContextoPersistencia = require("./ContextoPersistencia");
const BolsinRepositorio = require("./repositorios/BolsinRepositorio");
const EstadoRepositorio = require("./repositorios/EstadoRepositorio");
const UsuarioRepositorio = require("./repositorios/UsuarioRepositorio");
const VisorDatos = require("./VisorDatos");
const { sembrar } = require("./seed/datosIniciales");

/**
 * Punto de entrada de la capa de persistencia.
 * Arma conexión → modelos → mappers → repositorios y expone sólo los repositorios.
 *
 * @param {{ storage?: string, logging?: boolean|Function }} opciones
 */
function crearPersistencia(opciones = {}) {
  const sequelize = crearConexion(opciones);
  const modelos = definirModelos(sequelize);
  const ctx = new ContextoPersistencia();
  const mappers = crearMappers(modelos, ctx);
  const dependencias = { sequelize, modelos, ctx, mappers };

  const repositorios = {
    bolsines: new BolsinRepositorio(dependencias),
    estados: new EstadoRepositorio(dependencias),
    usuarios: new UsuarioRepositorio(dependencias),
  };

  return {
    repositorios,
    /** Lectura de la base para el visor de datos (/datos). No pasa por el dominio. */
    visorDatos: new VisorDatos(sequelize),

    /** Crea las tablas y, si la base está vacía, carga los datos iniciales. */
    async inicializar({ reiniciar = false, sembrarDatos = true } = {}) {
      await sequelize.sync({ force: reiniciar });
      if (sembrarDatos && (await modelos.Estado.count()) === 0) {
        await sembrar(repositorios);
      }
    },

    cerrar: () => sequelize.close(),
  };
}

module.exports = { crearPersistencia };
