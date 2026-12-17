/** TipoDocumentacion (DC). */
class TipoDocumentacion {
  #descripcion;
  #nombre;

  /**
   * @param {string} descripcion
   * @param {string} nombre
   */
  constructor(descripcion, nombre) {
    this.#descripcion = descripcion;
    this.#nombre = nombre;
  }

  /** DS paso 6: `Documentacion -> TipoDocumentacion : getNombre()`. @returns {string} */
  getNombre() {
    return this.#nombre;
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return { descripcion: this.#descripcion, nombre: this.#nombre };
  }
}

module.exports = TipoDocumentacion;
