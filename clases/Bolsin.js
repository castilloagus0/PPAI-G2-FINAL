const CambioEstadoBolsin = require("./CambioEstadoBolsin");

/**
 * Bolsin <<Context>> (DC). Conoce su CM de origen (rol cmOrigen), su CM de destino
 * (rol cmDestino, asociación bidireccional con ComisionMedica.bolsinesDestino), sus
 * remitos y su historial de cambios de estado. Delega la transición en su EstadoBolsin.
 */
class Bolsin {
  #fecha;
  #numeroPrecinto;
  #numeroBolsin;
  #numeroDerecinto;
  #peso;
  #cmOrigen;
  #cmDestino;
  #remitos;
  #cambiosEstado;

  /**
   * @param {string} fecha ISO-8601
   * @param {string} numeroPrecinto
   * @param {string} numeroBolsin
   * @param {string} numeroDerecinto
   * @param {number} peso
   * @param {import("./ComisionMedica")} cmOrigen
   * @param {import("./ComisionMedica")} cmDestino
   * @param {import("./Remito")[]} remitos 1..*
   * @param {CambioEstadoBolsin[]} cambiosEstado 1..*, con exactamente un cambio vigente
   */
  constructor(fecha, numeroPrecinto, numeroBolsin, numeroDerecinto, peso, cmOrigen, cmDestino, remitos, cambiosEstado) {
    this.#fecha = fecha;
    this.#numeroPrecinto = numeroPrecinto;
    this.#numeroBolsin = numeroBolsin;
    this.#numeroDerecinto = numeroDerecinto;
    this.#peso = peso;
    this.#cmOrigen = cmOrigen;
    this.#cmDestino = cmDestino;
    this.#remitos = [...remitos];
    this.#cambiosEstado = [...cambiosEstado];
    if (this.#remitos.length === 0) throw new Error(`El bolsín ${numeroPrecinto} debe tener al menos un remito.`);
    if (this.#cambiosEstado.filter((cambio) => cambio.sosActual()).length !== 1) {
      throw new Error(`El bolsín ${numeroPrecinto} debe tener exactamente un cambio de estado vigente.`);
    }
  }

  /** DS pasos 4 y 5. @returns {string} */
  getNumeroPrecinto() {
    return this.#numeroPrecinto;
  }

  /** DS paso 4 y CU 29. @returns {import("./ComisionMedica")} */
  getCMOrigen() {
    return this.#cmOrigen;
  }

  /**
   * DS paso 4: `getNumeroPrecinto()`, `getCMOrigen()` y `cmOrigen -> getNombre()`.
   * @returns {{numeroPrecinto: string, cmOrigen: string}}
   */
  mostrarDatos() {
    return { numeroPrecinto: this.getNumeroPrecinto(), cmOrigen: this.getCMOrigen().getNombre() };
  }

  /**
   * DS paso 6: loop por cada remito del bolsín, `Remito : getDatos()`.
   * @returns {ReturnType<import("./Remito")["getDatos"]>[]}
   */
  buscarDatosRemitos() {
    return this.#remitos.map((remito) => remito.getDatos());
  }

  /**
   * DS paso 3: `getCambioEstadoActual()` y `CambioEstadoBolsin : sosEnviado()`.
   * @returns {boolean}
   */
  sosEnviado() {
    return this.#getCambioEstadoActual().sosEnviado();
  }

  /**
   * DS paso 11. Firma del contexto: recibe los datos de la recepción, la fecha y el
   * responsable. El estado vigente solo decide el estado siguiente (`recibir()`);
   * el bolsín recibe cada remito y registra el nuevo cambio de estado.
   * @param {string} datosRecepcion opción de recepción elegida en el paso 8
   * @param {string} fechaHoraActual ISO-8601
   * @param {import("./Empleado")} responsableCE
   */
  recibir(datosRecepcion, fechaHoraActual, responsableCE) {
    const estadoActual = this.#getCambioEstadoActual().getEstado();
    const estadoNuevo = estadoActual.recibir();
    for (const remito of this.#remitos) {
      remito.recibir(datosRecepcion, fechaHoraActual, responsableCE);
    }
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  // ---- Privados en el DC (-) ----

  /** DC: `- getCambioEstadoActual()`. DS: `~*sosActual(): Boolean` sobre el historial. */
  #getCambioEstadoActual() {
    return this.#cambiosEstado.find((cambio) => cambio.sosActual());
  }

  /** DC: `- setEstado(estadoNuevo, fechaHoraActual, responsableCE)` */
  #setEstado(estadoNuevo, fechaHoraActual, responsableCE) {
    this.#crearCambioEstadoBolsin(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** DC: `- crearCambioEstadoBolsin(...)`. Cierra el cambio vigente y agrega el nuevo. */
  #crearCambioEstadoBolsin(estadoNuevo, fechaHoraActual, responsableCE) {
    this.#getCambioEstadoActual().setFechaHoraFin(fechaHoraActual);
    this.#cambiosEstado.push(new CambioEstadoBolsin(fechaHoraActual, estadoNuevo, responsableCE));
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return {
      fecha: this.#fecha,
      numeroPrecinto: this.#numeroPrecinto,
      numeroBolsin: this.#numeroBolsin,
      numeroDerecinto: this.#numeroDerecinto,
      peso: this.#peso,
      cmOrigen: this.#cmOrigen,
      cmDestino: this.#cmDestino,
      remitos: [...this.#remitos],
      cambiosEstado: [...this.#cambiosEstado],
    };
  }
}

module.exports = Bolsin;
