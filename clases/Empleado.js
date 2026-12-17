/** Empleado (DC). Asociación `Empleado -> "comisionMedica 1" ComisionMedica`. */
class Empleado {
  #legajo;
  #apellido;
  #email;
  #nombre;
  #comisionMedica;

  /**
   * @param {string} legajo
   * @param {string} apellido
   * @param {string} email
   * @param {string} nombre
   * @param {import("./ComisionMedica")} comisionMedica
   */
  constructor(legajo, apellido, email, nombre, comisionMedica) {
    this.#legajo = legajo;
    this.#apellido = apellido;
    this.#email = email;
    this.#nombre = nombre;
    this.#comisionMedica = comisionMedica;
  }

  /** DS paso 2: devuelve la instancia que el gestor referencia como cmUsuarioLog. */
  getComisionMedica() {
    return this.#comisionMedica;
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return {
      legajo: this.#legajo,
      apellido: this.#apellido,
      email: this.#email,
      nombre: this.#nombre,
      comisionMedica: this.#comisionMedica,
    };
  }
}

module.exports = Empleado;
