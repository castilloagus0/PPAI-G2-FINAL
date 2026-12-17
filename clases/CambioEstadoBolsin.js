/** CambioEstadoBolsin (DC): historial de estados del bolsín. */
class CambioEstadoBolsin {
  #fechaHoraFin;
  #fechaHoraInicio;
  #estado;
  #responsableCE;

  /**
   * DC: `+ new(fechaHoraActual, estadoNuevo, responsableCE)`.
   * @param {string} fechaHoraActual ISO-8601
   * @param {import("./EstadoBolsin").EstadoBolsin} estadoNuevo
   * @param {import("./Empleado")|null} responsableCE
   */
  constructor(fechaHoraActual, estadoNuevo, responsableCE) {
    this.#fechaHoraInicio = fechaHoraActual;
    this.#fechaHoraFin = null;
    this.#estado = estadoNuevo;
    this.#responsableCE = responsableCE ?? null;
  }

  /** @param {string} fechaHoraActual */
  setFechaHoraFin(fechaHoraActual) {
    this.#fechaHoraFin = fechaHoraActual;
  }

  /** @returns {boolean} */
  sosActual() {
    return this.#fechaHoraFin === null;
  }

  /** @returns {import("./EstadoBolsin").EstadoBolsin} */
  getEstado() {
    return this.#estado;
  }

  /** DS paso 3: `CambioBolsin -> EstadoBolsin : esEnviado()`. @returns {boolean} */
  sosEnviado() {
    return this.#estado.esEnviado();
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return {
      fechaHoraInicio: this.#fechaHoraInicio,
      fechaHoraFin: this.#fechaHoraFin,
      estado: this.#estado,
      responsableCE: this.#responsableCE,
    };
  }
}

module.exports = CambioEstadoBolsin;
