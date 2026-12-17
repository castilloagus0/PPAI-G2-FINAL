/** Rol (DC). Asociación `Usuario -> "1" Rol`. */
class Rol {
  #denominacion;

  /** @param {string} denominacion */
  constructor(denominacion) {
    this.#denominacion = denominacion;
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return { denominacion: this.#denominacion };
  }
}

module.exports = Rol;
