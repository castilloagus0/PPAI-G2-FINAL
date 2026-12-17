/**
 * ComisionMedica (DC). Rol cmDestino de la asociación bidireccional
 * `ComisionMedica "cmDestino 1" <-> "bolsinesDestino 0..*" Bolsin`: conoce los
 * bolsines que tiene como destino.
 */
class ComisionMedica {
  #codigo;
  #direccion;
  #email;
  #nombre;
  #telefono;
  #bolsinesDestino;

  /**
   * @param {string} codigo
   * @param {string} direccion
   * @param {string} email
   * @param {string} nombre
   * @param {string} telefono
   * @param {import("./Bolsin")[]} bolsinesDestino colección de la asociación (0..*).
   *   La completa la capa de persistencia, como la carga diferida de un ORM.
   */
  constructor(codigo, direccion, email, nombre, telefono, bolsinesDestino = []) {
    this.#codigo = codigo;
    this.#direccion = direccion;
    this.#email = email;
    this.#nombre = nombre;
    this.#telefono = telefono;
    this.#bolsinesDestino = bolsinesDestino;
  }

  /** DS pasos 2 y 4. @returns {string} */
  getNombre() {
    return this.#nombre;
  }

  /**
   * DS paso 3: loop por cada bolsín de bolsinesDestino, `Bolsin : sosEnviado()`.
   * Devuelve 0..*; «al menos uno» es la condición del flujo básico, no del dominio.
   * @returns {import("./Bolsin")[]}
   */
  buscarBolsinesEstadoEnviado() {
    return this.#bolsinesDestino.filter((bolsin) => bolsin.sosEnviado());
  }

  /** Soporte de persistencia (no forma parte del modelo de análisis). */
  getDatosPersistencia() {
    return {
      codigo: this.#codigo,
      direccion: this.#direccion,
      email: this.#email,
      nombre: this.#nombre,
      telefono: this.#telefono,
    };
  }
}

module.exports = ComisionMedica;
