/** Sesion (DC). Asociación `Sesion -> "usuario 1" Usuario`. */
class Sesion {
  #fechaHoraIn;
  #fechaHoraEg;
  #usuario;

  /**
   * @param {string} fechaHoraIn ISO-8601
   * @param {import("./Usuario")} usuario
   */
  constructor(fechaHoraIn, usuario) {
    this.#fechaHoraIn = fechaHoraIn;
    this.#fechaHoraEg = null;
    this.#usuario = usuario;
  }

  /** DS paso 2: `Sesion -> Usuario : getCMEmpleado()`. @returns {import("./ComisionMedica")} */
  getCMUsuarioLog() {
    return this.#usuario.getCMEmpleado();
  }

  /** DS paso 11: `Sesion -> Usuario : conocerEmpleado()`. @returns {import("./Empleado")} */
  conocerEmpleado() {
    return this.#usuario.conocerEmpleado();
  }
}

module.exports = Sesion;
