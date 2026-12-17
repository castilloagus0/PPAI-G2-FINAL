/**
 * Estado (DC): superclase abstracta de las tres jerarquías del patrón State
 * (EstadoBolsin, EstadoRemito y EstadoDocumentacion).
 * @abstract
 */
class Estado {
  #ambito;
  #descripcion;
  #nombre;

  /**
   * @param {string} ambito "Bolsin" | "Remito" | "Documentacion"
   * @param {string} descripcion
   * @param {string} nombre
   */
  constructor(ambito, descripcion, nombre) {
    if (new.target === Estado) throw new TypeError("Estado es abstracta.");
    this.#ambito = ambito;
    this.#descripcion = descripcion;
    this.#nombre = nombre;
  }

  /** @returns {string} */
  getAmbito() {
    return this.#ambito;
  }

  /** @returns {string} */
  getDescripcion() {
    return this.#descripcion;
  }

  /** @returns {string} */
  getNombre() {
    return this.#nombre;
  }
}

module.exports = Estado;
