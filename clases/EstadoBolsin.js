const Estado = require("./Estado");

/**
 * EstadoBolsin <<State>> (DC). El contexto es Bolsin.
 * Los eventos que un estado concreto no redefine no están permitidos.
 * @abstract
 */
class EstadoBolsin extends Estado {
  /**
   * @param {string} nombre
   * @param {string} descripcion
   */
  constructor(nombre, descripcion) {
    super("Bolsin", descripcion, nombre);
    if (new.target === EstadoBolsin) throw new TypeError("EstadoBolsin es abstracta.");
  }

  /** @returns {EstadoBolsin} */
  recibir() {
    throw new Error(`No se puede recibir un bolsín en estado «${this.getNombre()}».`);
  }

  /** @returns {boolean} */
  esEnviado() {
    return false;
  }
}

/** EnviadoBolsin <<ConcreteState>> (DC). */
class EnviadoBolsin extends EstadoBolsin {
  constructor() {
    super("Enviado", "Bolsín despachado desde la CM de origen");
  }

  /** DS paso 11: `EnviadoBolsin -> RecibidoBolsin : new()`. @returns {EstadoBolsin} */
  recibir() {
    return new RecibidoEnCMDestino();
  }

  /** @returns {boolean} */
  esEnviado() {
    return true;
  }
}

/** RecibidoEnCMDestino <<ConcreteState>> (DC): `+ new()`. */
class RecibidoEnCMDestino extends EstadoBolsin {
  constructor() {
    super("Recibido en CM destino", "Bolsín recibido en la CM de destino");
  }
}

module.exports = { EstadoBolsin, EnviadoBolsin, RecibidoEnCMDestino };
