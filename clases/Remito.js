const CambioEstadoRemito = require("./CambioEstadoRemito");

/**
 * Remito <<Context>> (DC). Compone sus detalles (1..*) y su historial de cambios de
 * estado (1..*). Usa la Documentacion que le devuelve cada detalle (`Remito ..> Documentacion`).
 */
class Remito {
  #fecha;
  #numero;
  #remito;
  #detalles;
  #cambiosEstado;

  /**
   * @param {string} fecha ISO-8601
   * @param {string} numero
   * @param {string} remito
   * @param {import("./DetalleRemitos")[]} detalles 1..*
   * @param {CambioEstadoRemito[]} cambiosEstado 1..*, con exactamente un cambio vigente
   */
  constructor(fecha, numero, remito, detalles, cambiosEstado) {
    this.#fecha = fecha;
    this.#numero = numero;
    this.#remito = remito;
    this.#detalles = [...detalles];
    this.#cambiosEstado = [...cambiosEstado];
    if (this.#detalles.length === 0) throw new Error(`El remito ${numero} debe tener al menos un detalle.`);
    if (this.#cambiosEstado.filter((cambio) => cambio.sosActual()).length !== 1) {
      throw new Error(`El remito ${numero} debe tener exactamente un cambio de estado vigente.`);
    }
  }

  /** DS paso 6. @returns {string} */
  getNumero() {
    return this.#numero;
  }

  /**
   * DS paso 6: `getNumero()` y, por cada detalle, `DetalleRemitos : getDocumentacion()`,
   * `Documentacion : getAsunto()` y `Documentacion : getTipoDocumentacion()`.
   * @returns {{numero: string, documentacion: {asunto: string, tipoDocumentacion: string}[]}}
   */
  getDatos() {
    return {
      numero: this.getNumero(),
      documentacion: this.#detalles.map((detalle) => {
        const documentacion = detalle.getDocumentacion();
        return { asunto: documentacion.getAsunto(), tipoDocumentacion: documentacion.getTipoDocumentacion() };
      }),
    };
  }

  /**
   * DS paso 11, loop por cada remito del bolsín. Cada detalle actualiza su
   * documentación y luego el estado vigente del remito decide el siguiente.
   * @param {string} datosRecepcion
   * @param {string} fechaHoraActual
   * @param {import("./Empleado")} responsableCE
   */
  recibir(datosRecepcion, fechaHoraActual, responsableCE) {
    const estadoActual = this.#getCambioEstadoActual().getEstado();
    for (const detalle of this.#detalles) {
      detalle.actualizarEstadoDoc(datosRecepcion, fechaHoraActual, responsableCE);
    }
    const estadoNuevo = estadoActual.recibir(datosRecepcion);
    this.#setEstado(estadoNuevo, fechaHoraActual, responsableCE);
  }

  // ---- Privados en el DC (-) ----

  /** DC: `- getCambioEstadoActual()`. DS: `~*sosActual(): Boolean` sobre el historial. */
  #getCambioEstadoActual() {
    return this.#cambiosEstado.find((cambio) => cambio.sosActual());
  }

  /** DC: `- setEstado(estadoNuevo, fechaHoraActual, responsableCE)` */
  #setEstado(estadoNuevo, fechaHoraActual, responsableCE) {
    this.#crearCambioEstadoRemito(estadoNuevo, fechaHoraActual, responsableCE);
  }

  /** DC: `- crearCambioEstadoRemito(...)`. Cierra el cambio vigente y agrega el nuevo. */
  #crearCambioEstadoRemito(estadoNuevo, fechaHoraActual, responsableCE) {
    this.#getCambioEstadoActual().setFechaHoraFin(fechaHoraActual);
    this.#cambiosEstado.push(new CambioEstadoRemito(fechaHoraActual, estadoNuevo, responsableCE));
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return {
      fecha: this.#fecha,
      numero: this.#numero,
      remito: this.#remito,
      detalles: [...this.#detalles],
      cambiosEstado: [...this.#cambiosEstado],
    };
  }
}

module.exports = Remito;
