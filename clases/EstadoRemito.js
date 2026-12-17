const Estado = require("./Estado");

/**
 * EstadoRemito <<State>> (DC). El contexto es Remito.
 * Los eventos que un estado concreto no redefine no están permitidos.
 * @abstract
 */
class EstadoRemito extends Estado {
  /**
   * @param {string} nombre
   * @param {string} descripcion
   */
  constructor(nombre, descripcion) {
    super("Remito", descripcion, nombre);
    if (new.target === EstadoRemito) throw new TypeError("EstadoRemito es abstracta.");
  }

  /**
   * @param {string} datosRecepcion
   * @returns {EstadoRemito}
   */
  recibir(datosRecepcion) {
    throw new Error(`No se puede recibir un remito en estado «${this.getNombre()}» con «${datosRecepcion}».`);
  }
}

/** EnBolsinEnviadoRemito <<ConcreteState>> (DC). */
class EnBolsinEnviadoRemito extends EstadoRemito {
  constructor() {
    super("En Bolsín Enviado", "Remito contenido en un bolsín enviado");
  }

  /**
   * DS paso 11: `EnBolsinEnviadoRemito --> RecibidoYAceptadoRemito : new()` (<<create>>).
   * El análisis define una sola salida: [documentación recibida = documentación registrada].
   * Cualquier otra opción no tiene transición modelada para el remito.
   * @param {string} datosRecepcion
   * @returns {EstadoRemito}
   */
  recibir(datosRecepcion) {
    if (datosRecepcion === "contenidoIgualAlRegistrado") return new RecibidoYAceptadoRemito();
    return super.recibir(datosRecepcion);
  }
}

/** RecibidoYAceptadoRemito <<ConcreteState>> (DC): `+ new()`. */
class RecibidoYAceptadoRemito extends EstadoRemito {
  constructor() {
    super("Recibido y Aceptado", "Remito recibido y aceptado");
  }
}

module.exports = { EstadoRemito, EnBolsinEnviadoRemito, RecibidoYAceptadoRemito };
