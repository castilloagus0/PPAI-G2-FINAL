const Estado = require("./Estado");

/**
 * EstadoDocumentacion <<State>> (DC). El contexto es Documentacion.
 * Cada estado concreto redefine solo los eventos que tienen salida en
 * analisis/MaquinaDeEstados.puml, verifica sus guardas y devuelve el estado destino.
 * Los demás eventos se rechazan por defecto.
 *
 * datosRecepcion es la opción de recepción elegida en el CU 28 (paso 8). Cada
 * valor hace verdadera una guarda de la ME:
 *   "contenidoIgualAlRegistrado"          [documentación recibida = documentación registrada]
 *   "documentacionNoCorrespondeAlDestino" [documentación recibida ≠ documentación registrada] ó [CM ≠ CM Destino]
 *   "faltaDocumentacion"                  [documentacion=incompleta]
 *   "redirigirAOtraArea"                  [CM = CMC]
 * @abstract
 */
class EstadoDocumentacion extends Estado {
  /** @param {string} nombre */
  constructor(nombre, descripcion = nombre) {
    super("Documentacion", descripcion, nombre);
    if (new.target === EstadoDocumentacion) throw new TypeError("EstadoDocumentacion es abstracta.");
  }

  /** @returns {EstadoDocumentacion} */
  remitar() { return this.#eventoNoPermitido("remitar"); }

  /** @returns {EstadoDocumentacion} */
  cancelar() { return this.#eventoNoPermitido("cancelar"); }

  /** @param {boolean} remitosEnBolsin @returns {EstadoDocumentacion} */
  agregarABolsin(remitosEnBolsin) { return this.#eventoNoPermitido("agregarABolsin"); }

  /** @param {boolean} documentacionPermanece @returns {EstadoDocumentacion} */
  modificarDocEnBolsin(documentacionPermanece) { return this.#eventoNoPermitido("modificarDocEnBolsin"); }

  /** @param {boolean} documentacionPermanece @returns {EstadoDocumentacion} */
  eliminarDeBolsin(documentacionPermanece) { return this.#eventoNoPermitido("eliminarDeBolsin"); }

  /** @returns {EstadoDocumentacion} */
  enviar() { return this.#eventoNoPermitido("enviar"); }

  /** @param {string} datosRecepcion @returns {EstadoDocumentacion} */
  recibir(datosRecepcion) { return this.#eventoNoPermitido("recibir"); }

  /** @param {string} datosRecepcion @returns {EstadoDocumentacion} */
  rechazar(datosRecepcion) { return this.#eventoNoPermitido("rechazar"); }

  /** @returns {EstadoDocumentacion} */
  corregir() { return this.#eventoNoPermitido("corregir"); }

  /** @returns {EstadoDocumentacion} */
  darDebaja() { return this.#eventoNoPermitido("darDebaja"); }

  #eventoNoPermitido(evento) {
    throw new Error(`El evento ${evento}() no está permitido para documentación en estado «${this.getNombre()}».`);
  }
}

/** Valores de datosRecepcion que corresponden a una guarda de la ME. */
const DATOS_RECEPCION = Object.freeze([
  "contenidoIgualAlRegistrado",
  "documentacionNoCorrespondeAlDestino",
  "faltaDocumentacion",
  "redirigirAOtraArea",
]);

/** Rechaza un valor de datosRecepcion que no corresponde a ninguna guarda de la ME. */
function validarDatosRecepcion(datosRecepcion) {
  if (!DATOS_RECEPCION.includes(datosRecepcion)) {
    throw new Error("Los datos de recepción no corresponden a ninguna guarda de la máquina de estados.");
  }
  return datosRecepcion;
}

/** Registrada <<ConcreteState>>. ME: `[*] --> REGISTRADA : CU7 / new()`. */
class Registrada extends EstadoDocumentacion {
  constructor() { super("Registrada"); }

  /** ME: REGISTRADA --> EN_REMITO : CU15 / remitar() */
  remitar() { return new EnRemito(); }

  /** ME: REGISTRADA --> DE_BAJA : CU9 / darDebaja() */
  darDebaja() { return new DeBaja(); }
}

/** EnRemito <<ConcreteState>>. */
class EnRemito extends EstadoDocumentacion {
  constructor() { super("En Remito"); }

  /** ME: EN_REMITO --> REGISTRADA : CU17 / cancelar() */
  cancelar() { return new Registrada(); }

  /** ME: EN_REMITO --> BOLSIN_SALIENTE : agregarABolsin(remitosEnBolsin) [remitos en bolsin = si] */
  agregarABolsin(remitosEnBolsin) {
    if (remitosEnBolsin === true) return new EnBolsinSaliente();
    return super.agregarABolsin(remitosEnBolsin);
  }
}

/** EnBolsinSaliente <<ConcreteState>>. */
class EnBolsinSaliente extends EstadoDocumentacion {
  constructor() { super("En Bolsín Saliente"); }

  /** ME: BOLSIN_SALIENTE --> BOLSIN_SALIENTE : CU20 / modificarDocEnBolsin(documentacionPermanece) [documentacion se queda en bolsin = si] */
  modificarDocEnBolsin(documentacionPermanece) {
    if (documentacionPermanece === true) return new EnBolsinSaliente();
    return super.modificarDocEnBolsin(documentacionPermanece);
  }

  /** ME: BOLSIN_SALIENTE --> EN_REMITO : CU20-21 / eliminarDeBolsin(documentacionPermanece) [documentacion se queda en bolsin = no] */
  eliminarDeBolsin(documentacionPermanece) {
    if (documentacionPermanece === false) return new EnRemito();
    return super.eliminarDeBolsin(documentacionPermanece);
  }

  /** ME: BOLSIN_SALIENTE --> BOLSIN_ENVIADO : CU27 / enviar() */
  enviar() { return new EnBolsinEnviado(); }
}

/** EnBolsinEnviado <<ConcreteState>>. */
class EnBolsinEnviado extends EstadoDocumentacion {
  constructor() { super("En Bolsín Enviado"); }

  /**
   * ME, evento CU28 / recibir(datosRecepcion). Cada opción hace verdadera una sola guarda:
   *   [documentación recibida = documentación registrada]  --> RECIBIDA_ACEPTADA (DS paso 11, <<create>>)
   *   [documentación recibida ≠ registrada] ó [CM ≠ CM Destino] --> RECIBIDA_RECHAZADA
   *   [documentacion=incompleta]                           --> NO_RECIBIDA
   *   [CM = CMC]                                           --> REDIRIGIR
   */
  recibir(datosRecepcion) {
    switch (validarDatosRecepcion(datosRecepcion)) {
      case "contenidoIgualAlRegistrado": return new RecibidaYAceptada();
      case "documentacionNoCorrespondeAlDestino": return new RecibidaYRechazada();
      case "faltaDocumentacion": return new NoRecibida();
      case "redirigirAOtraArea": return new ParaRedirigir();
    }
  }
}

/** RecibidaYAceptada <<ConcreteState>> (DC): `+ new()`. Estado final de la ME. */
class RecibidaYAceptada extends EstadoDocumentacion {
  constructor() { super("Recibida y Aceptada"); }
}

/** RecibidaYRechazada <<ConcreteState>>. */
class RecibidaYRechazada extends EstadoDocumentacion {
  constructor() { super("Recibida y Rechazada"); }

  /** ME: RECIBIDA_RECHAZADA --> REGISTRADA : CU31 / corregir() */
  corregir() { return new Registrada(); }
}

/** ParaRedirigir <<ConcreteState>>. */
class ParaRedirigir extends EstadoDocumentacion {
  constructor() { super("Para Redirigir"); }

  /** ME: REDIRIGIR --> RECIBIDA_ACEPTADA : CU28 / recibir(datosRecepcion) [documentación recibida = documentación registrada] */
  recibir(datosRecepcion) {
    if (validarDatosRecepcion(datosRecepcion) === "contenidoIgualAlRegistrado") return new RecibidaYAceptada();
    return super.recibir(datosRecepcion);
  }

  /** ME: REDIRIGIR --> RECIBIDA_RECHAZADA : CU28 / rechazar(datosRecepcion) [documentación recibida ≠ documentación registrada] */
  rechazar(datosRecepcion) {
    if (validarDatosRecepcion(datosRecepcion) !== "contenidoIgualAlRegistrado") return new RecibidaYRechazada();
    return super.rechazar(datosRecepcion);
  }
}

/** NoRecibida <<ConcreteState>>. */
class NoRecibida extends EstadoDocumentacion {
  constructor() { super("No Recibida"); }

  /** ME: NO_RECIBIDA --> REGISTRADA : CU21 / corregir() */
  corregir() { return new Registrada(); }

  /** ME: NO_RECIBIDA --> DE_BAJA : CU9 / darDebaja() */
  darDebaja() { return new DeBaja(); }
}

/** DeBaja <<ConcreteState>>. Estado final de la ME. */
class DeBaja extends EstadoDocumentacion {
  constructor() { super("De Baja"); }
}

module.exports = {
  EstadoDocumentacion, Registrada, EnRemito, EnBolsinSaliente, EnBolsinEnviado,
  RecibidaYAceptada, RecibidaYRechazada, ParaRedirigir, NoRecibida, DeBaja,
};
