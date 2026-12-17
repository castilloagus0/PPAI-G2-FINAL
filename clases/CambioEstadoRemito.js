/** CambioEstadoRemito (DC): historial de estados del remito. */
class CambioEstadoRemito {
  #fechaHoraFin;
  #fechaHoraInicio;
  #estado;
  #responsableCE;

  /**
   * DC: `+ new(fechaHoraActual, estadoNuevo, responsableCE)`.
   * @param {string} fechaHoraActual ISO-8601
   * @param {import("./EstadoRemito").EstadoRemito} estadoNuevo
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

  /** @returns {import("./EstadoRemito").EstadoRemito} */
  getEstado() {
    return this.#estado;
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

module.exports = CambioEstadoRemito;
