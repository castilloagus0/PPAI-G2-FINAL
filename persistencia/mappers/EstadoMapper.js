const estadosBolsin = require("../../clases/EstadoBolsin");
const estadosRemito = require("../../clases/EstadoRemito");
const estadosDocumentacion = require("../../clases/EstadoDocumentacion");

// Registro del patrón State: (ámbito, nombre) persistidos -> subclase concreta.
const CLASES_ESTADO = [
  estadosBolsin.EnviadoBolsin, estadosBolsin.RecibidoEnCMDestino,
  estadosRemito.EnBolsinEnviadoRemito, estadosRemito.RecibidoYAceptadoRemito,
  estadosDocumentacion.Registrada, estadosDocumentacion.EnRemito, estadosDocumentacion.EnBolsinSaliente,
  estadosDocumentacion.EnBolsinEnviado, estadosDocumentacion.RecibidaYAceptada, estadosDocumentacion.RecibidaYRechazada,
  estadosDocumentacion.ParaRedirigir, estadosDocumentacion.NoRecibida, estadosDocumentacion.DeBaja,
];
const clave = (ambito, nombre) => `${ambito}|${nombre}`;
const CLASE_POR_CLAVE = new Map(CLASES_ESTADO.map((ClaseEstado) => {
  const estado = new ClaseEstado();
  return [clave(estado.getAmbito(), estado.getNombre()), ClaseEstado];
}));

/**
 * Una sola tabla `estado` para los tres ámbitos. Al leer, cada fila se convierte
 * en una instancia de su estado concreto. Ninguna regla de negocio compara nombres:
 * el nombre solo identifica a la subclase.
 */
class EstadoMapper {
  #modelo;
  #ctx;

  constructor(modelos, ctx) {
    this.#modelo = modelos.Estado;
    this.#ctx = ctx;
  }

  /** Una instancia de cada estado concreto: catálogo inicial de la tabla. */
  static crearCatalogo() {
    return CLASES_ESTADO.map((ClaseEstado) => new ClaseEstado());
  }

  aDominio(fila) {
    const llave = clave(fila.ambito, fila.nombre);
    const ClaseEstado = CLASE_POR_CLAVE.get(llave);
    if (!ClaseEstado) throw new Error(`Estado desconocido: «${fila.ambito} / ${fila.nombre}».`);
    this.#ctx.setIdPorClave("Estado", llave, fila.id);
    return new ClaseEstado();
  }

  async guardar(estado, transaction) {
    const llave = clave(estado.getAmbito(), estado.getNombre());
    const idConocido = this.#ctx.getIdPorClave("Estado", llave);
    if (idConocido) return idConocido;
    const [fila] = await this.#modelo.findOrCreate({
      where: { ambito: estado.getAmbito(), nombre: estado.getNombre() },
      defaults: { descripcion: estado.getDescripcion() },
      transaction,
    });
    this.#ctx.setIdPorClave("Estado", llave, fila.id);
    return fila.id;
  }
}

module.exports = EstadoMapper;
