/** Usuario (DC). Asociaciones `Usuario -> "empleado 1" Empleado` y `Usuario -> "rol 1" Rol`. */
class Usuario {
  #nombre;
  #password;
  #rol;
  #empleado;

  /**
   * @param {string} nombre
   * @param {string} password hash de la contraseña (nunca en texto plano)
   * @param {import("./Rol")} rol
   * @param {import("./Empleado")} empleado
   */
  constructor(nombre, password, rol, empleado) {
    this.#nombre = nombre;
    this.#password = password;
    this.#rol = rol;
    this.#empleado = empleado;
  }

  /** DS paso 2: `Usuario -> Empleado : getComisionMedica()`. @returns {import("./ComisionMedica")} */
  getCMEmpleado() {
    return this.#empleado.getComisionMedica();
  }

  /** DS paso 11: responsable del cambio de estado. @returns {import("./Empleado")} */
  conocerEmpleado() {
    return this.#empleado;
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return { nombre: this.#nombre, password: this.#password, rol: this.#rol, empleado: this.#empleado };
  }
}

module.exports = Usuario;
