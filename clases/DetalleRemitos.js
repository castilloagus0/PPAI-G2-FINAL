/** DetalleRemitos (DC): vincula un remito con una documentación (`-> "documentacion 1"`). */
class DetalleRemitos {
  #areaCMCDestino;
  #documentacion;

  /**
   * @param {string|null} areaCMCDestino
   * @param {import("./Documentacion")} documentacion
   */
  constructor(areaCMCDestino, documentacion) {
    this.#areaCMCDestino = areaCMCDestino ?? null;
    this.#documentacion = documentacion;
  }

  /** DS paso 6: devuelve la documentación que el remito consulta. @returns {import("./Documentacion")} */
  getDocumentacion() {
    return this.#documentacion;
  }

  /**
   * DS paso 11: `DetalleRemitos -> Documentacion : recibir(datosRecepcion, fechaHoraActual, responsableCE)`.
   * @param {string} datosRecepcion
   * @param {string} fechaHoraActual
   * @param {import("./Empleado")} responsableCE
   */
  actualizarEstadoDoc(datosRecepcion, fechaHoraActual, responsableCE) {
    this.#documentacion.recibir(datosRecepcion, fechaHoraActual, responsableCE);
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return { areaCMCDestino: this.#areaCMCDestino, documentacion: this.#documentacion };
  }
}

module.exports = DetalleRemitos;
