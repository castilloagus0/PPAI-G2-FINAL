const CambioEstadoDocumentacion = require("./CambioEstadoDocumentacion");

/**
 * Documentacion <<Context>> (DC). El estado vigente (/estadoActual) es el del único
 * cambio vigente de su historial. Cada evento de la ME lo resuelve ese estado, que
 * devuelve el estado siguiente; la documentación registra el nuevo cambio.
 */
class Documentacion {
  #asunto;
  #fechaBase;
  #numero;
  #tipoDocumentacion;
  #cambiosEstado;

  /**
   * @param {string} asunto
   * @param {string} fechaBase ISO-8601
   * @param {string} numero
   * @param {import("./TipoDocumentacion")} tipoDocumentacion
   * @param {CambioEstadoDocumentacion[]} cambiosEstado 1..*, con exactamente un cambio vigente
   */
  constructor(asunto, fechaBase, numero, tipoDocumentacion, cambiosEstado) {
    this.#asunto = asunto;
    this.#fechaBase = fechaBase;
    this.#numero = numero;
    this.#tipoDocumentacion = tipoDocumentacion;
    this.#cambiosEstado = [...cambiosEstado];
    if (this.#cambiosEstado.filter((cambio) => cambio.sosActual()).length !== 1) {
      throw new Error(`La documentación ${numero} debe tener exactamente un cambio de estado vigente.`);
    }
  }

  /** DS paso 6. @returns {string} */
  getAsunto() {
    return this.#asunto;
  }

  /** DS paso 6: `Documentacion -> TipoDocumentacion : getNombre()`. @returns {string} */
  getTipoDocumentacion() {
    return this.#tipoDocumentacion.getNombre();
  }

  // ---- Eventos de la máquina de estados (contexto: fecha y responsable) ----

  /** ME: CU15 / remitar() */
  remitar(fechaHoraActual, responsableCE) {
    this.#setEstado(this.#getCambioEstadoActual().getEstado().remitar(), fechaHoraActual, responsableCE);
  }

  /** ME: CU17 / cancelar() */
  cancelar(fechaHoraActual, responsableCE) {
    this.#setEstado(this.#getCambioEstadoActual().getEstado().cancelar(), fechaHoraActual, responsableCE);
  }

  /** ME: CU19-20 / agregarABolsin(remitosEnBolsin) [remitos en bolsin = si] */
  agregarABolsin(remitosEnBolsin, fechaHoraActual, responsableCE) {
    const estadoNuevo = this.#getCambioEstadoActual().getEstado().agregarABolsin(remitosEnBolsin);
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** ME: CU20 / modificarDocEnBolsin(documentacionPermanece) [documentacion se queda en bolsin = si] */
  modificarDocEnBolsin(documentacionPermanece, fechaHoraActual, responsableCE) {
    const estadoNuevo = this.#getCambioEstadoActual().getEstado().modificarDocEnBolsin(documentacionPermanece);
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** ME: CU20-21 / eliminarDeBolsin(documentacionPermanece) [documentacion se queda en bolsin = no] */
  eliminarDeBolsin(documentacionPermanece, fechaHoraActual, responsableCE) {
    const estadoNuevo = this.#getCambioEstadoActual().getEstado().eliminarDeBolsin(documentacionPermanece);
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** ME: CU27 / enviar() */
  enviar(fechaHoraActual, responsableCE) {
    this.#setEstado(this.#getCambioEstadoActual().getEstado().enviar(), fechaHoraActual, responsableCE);
  }

  /**
   * DS paso 11 / ME: CU28 / recibir(datosRecepcion).
   * El contexto recibe (datosRecepcion, fechaHoraActual, responsableCE); el estado
   * solo recibe datosRecepcion, porque únicamente decide el estado siguiente.
   * @param {string} datosRecepcion
   * @param {string} fechaHoraActual
   * @param {import("./Empleado")} responsableCE
   */
  recibir(datosRecepcion, fechaHoraActual, responsableCE) {
    const estadoNuevo = this.#getCambioEstadoActual().getEstado().recibir(datosRecepcion);
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** ME: CU28 / rechazar(datosRecepcion) [documentación recibida ≠ documentación registrada] */
  rechazar(datosRecepcion, fechaHoraActual, responsableCE) {
    const estadoNuevo = this.#getCambioEstadoActual().getEstado().rechazar(datosRecepcion);
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** ME: CU21 y CU31 / corregir() */
  corregir(fechaHoraActual, responsableCE) {
    this.#setEstado(this.#getCambioEstadoActual().getEstado().corregir(), fechaHoraActual, responsableCE);
  }

  /** ME: CU9 / darDebaja() */
  darDebaja(fechaHoraActual, responsableCE) {
    this.#setEstado(this.#getCambioEstadoActual().getEstado().darDebaja(), fechaHoraActual, responsableCE);
  }

  // ---- Privados en el DC (-) ----

  /** DC: `- getCambioEstadoActual()`. DS: `~*sosActual(): Boolean` sobre el historial. */
  #getCambioEstadoActual() {
    return this.#cambiosEstado.find((cambio) => cambio.sosActual());
  }

  /** DC: `- setEstado(estadoNuevo, fechaHoraActual, responsableCE)` */
  #setEstado(estadoNuevo, fechaHoraActual, responsableCE) {
    this.#crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** DC: `- crearCambioEstadoDocumentacion(...)`. Cierra el cambio vigente y agrega el nuevo. */
  #crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual, responsableCE) {
    this.#getCambioEstadoActual().setFechaHoraFin(fechaHoraActual);
    this.#cambiosEstado.push(new CambioEstadoDocumentacion(fechaHoraActual, estadoNuevo, responsableCE));
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return {
      asunto: this.#asunto,
      fechaBase: this.#fechaBase,
      numero: this.#numero,
      tipoDocumentacion: this.#tipoDocumentacion,
      cambiosEstado: [...this.#cambiosEstado],
    };
  }
}

module.exports = Documentacion;
