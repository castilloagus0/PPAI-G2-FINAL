const { notificarRecepcionBolsin } = require("./CU29NotificarRecepcionBolsin");

/**
 * Paso 7: opciones de recepción (atributo opcionesRecepcionBolsin del DC). El código
 * de la opción elegida es datosRecepcion, el dato que usan los estados para evaluar
 * las guardas de la ME. Solo la primera (flujo básico) está habilitada; las otras
 * corresponden a los flujos alternativos A3, A4 y A5, fuera del alcance de esta entrega.
 */
const OPCIONES_RECEPCION_BOLSIN = Object.freeze([
  Object.freeze({ codigo: "contenidoIgualAlRegistrado", descripcion: "El contenido del bolsín es igual al registrado", habilitada: true }),
  Object.freeze({ codigo: "faltaDocumentacion", descripcion: "No se recibe toda la documentación asociada a los remitos que contiene el bolsín", habilitada: false }),
  Object.freeze({ codigo: "documentacionNoCorrespondeAlDestino", descripcion: "Existe documentación que no corresponde al destino (CM del usuario logueado)", habilitada: false }),
  Object.freeze({ codigo: "redirigirAOtraArea", descripcion: "La documentación se debe redirigir a otra área", habilitada: false }),
]);

/**
 * GestorRegistrarRecepcionBolsin <<control>> (DC). Coordina el CU sin conocer la
 * estructura interna del dominio: obtiene la CM por la sesión, le pide a la CM sus
 * bolsines enviados y al bolsín seleccionado sus remitos y su recepción.
 */
class GestorRegistrarRecepcionBolsin {
  // Atributos del DC
  #opcionesRecepcionBolsin;
  #datosRecepcion;
  #fechaHoraActual;
  // Roles de asociación del DC
  #pantalla;               // PantallaRegistrarRecepcionBolsin "pantalla 1" <-> "gestor 1"
  #cmUsuarioLog;           // -> "cmUsuarioLog 1" ComisionMedica
  #bolsinesEstadoEnviado;  // -> "bolsinesEstadoEnviado 0..*" Bolsin
  #bolsinSeleccionado;     // -> "bolsinSeleccionado 0..1" Bolsin
  // Dependencia del DC (Gestor ..> Sesion) y soporte de persistencia
  #sesion;
  #bolsinRepositorio;

  /**
   * @param {object} pantalla boundary que recibe los mensajes Gestor -> Pantalla
   * @param {import("../clases/Sesion")} sesion sesión del usuario logueado
   * @param {import("../persistencia/repositorios/BolsinRepositorio")} bolsinRepositorio
   */
  constructor(pantalla, sesion, bolsinRepositorio) {
    this.#pantalla = pantalla;
    this.#sesion = sesion;
    this.#bolsinRepositorio = bolsinRepositorio;
    this.#opcionesRecepcionBolsin = OPCIONES_RECEPCION_BOLSIN;
    this.#reiniciar();
  }

  /** Paso 1: `Pantalla -> Gestor : registrarRecepcionBolsin()`. Pasos 2 a 4. */
  async registrarRecepcionBolsin() {
    this.#reiniciar();
    this.buscarCMUsuario();
    this.#pantalla.mostrarCMUsuarioLog(this.#cmUsuarioLog.getNombre());
    await this.buscarBolsinesEstadoEnviado();
    this.#pantalla.mostrarBolsinesEstadoEnviado(this.#bolsinesEstadoEnviado.map((bolsin) => bolsin.mostrarDatos()));
  }

  /** Paso 2: `Gestor -> Sesion : getCMUsuarioLog(): ComisionMedica`. */
  buscarCMUsuario() {
    this.#cmUsuarioLog = this.#sesion.getCMUsuarioLog();
  }

  /** Paso 3: `Gestor -> cmUsuarioLog : buscarBolsinesEstadoEnviado(): Bolsin[]`. */
  async buscarBolsinesEstadoEnviado() {
    // Persistencia: completa la colección bolsinesDestino de la CM (carga diferida).
    await this.#bolsinRepositorio.cargarBolsinesDestino(this.#cmUsuarioLog);
    this.#bolsinesEstadoEnviado = this.#cmUsuarioLog.buscarBolsinesEstadoEnviado();
  }

  /**
   * Paso 5: `Pantalla -> Gestor : tomarSeleccionBolsin(numeroPrecinto)`. Pasos 6 y 7.
   * @param {string} numeroPrecinto clave única del bolsín elegido
   */
  tomarSeleccionBolsin(numeroPrecinto) {
    this.#bolsinSeleccionado =
      this.#bolsinesEstadoEnviado.find((bolsin) => bolsin.getNumeroPrecinto() === numeroPrecinto) ?? null;
    if (!this.#bolsinSeleccionado) {
      throw new Error(`El bolsín con precinto «${numeroPrecinto}» no está entre los bolsines enviados a tu CM.`);
    }
    this.#datosRecepcion = null;
    const datosRemitos = this.buscarRemitosAsociadosABolsin();
    this.#pantalla.mostrarDatosRemitos(datosRemitos);
    this.#pantalla.mostrarOpcionesRecepcionBolsin(this.#opcionesRecepcionBolsin);
  }

  /** Paso 6: `Gestor -> bolsinSeleccionado : buscarDatosRemitos(): String[]`. */
  buscarRemitosAsociadosABolsin() {
    return this.#bolsinSeleccionado.buscarDatosRemitos();
  }

  /**
   * Paso 8: `Pantalla -> Gestor : tomarSeleccionOpcion(opcionRecepcion)`.
   * datosRecepcion = opcionRecepcion (nota del DS).
   * @param {string} opcionRecepcion código de la opción elegida
   */
  tomarSeleccionOpcion(opcionRecepcion) {
    if (!this.#bolsinSeleccionado) throw new Error("Primero seleccioná un bolsín.");
    const opcion = this.#opcionesRecepcionBolsin.find((item) => item.codigo === opcionRecepcion);
    if (!opcion) throw new Error("La opción de recepción no es válida.");
    if (!opcion.habilitada) {
      throw new Error("Esa opción corresponde a un flujo alternativo que no está implementado en esta entrega.");
    }
    this.#datosRecepcion = opcionRecepcion;
    this.solicitarConfirmacionOpc();
  }

  /** Paso 9: `Gestor -> Pantalla : mostrarSolicitudConfirmacion(opcionRecepcion)`. */
  solicitarConfirmacionOpc() {
    this.#pantalla.mostrarSolicitudConfirmacion(this.#datosRecepcion);
  }

  /** Paso 10: `Pantalla -> Gestor : tomarConfirmacionOpc()`. Pasos 11 y 12. */
  async tomarConfirmacionOpc() {
    if (!this.#bolsinSeleccionado || !this.#datosRecepcion) {
      throw new Error("No hay una opción de recepción pendiente de confirmación.");
    }
    try {
      this.actualizarEstadoBolsin();
      // Bolsín, remitos, documentación e historiales se guardan en una única transacción.
      await this.#bolsinRepositorio.guardar(this.#bolsinSeleccionado);
    } catch (error) {
      this.#reiniciar();
      throw error;
    }
    notificarRecepcionBolsin(this.#bolsinSeleccionado); // <<include>> CU 29
    this.#pantalla.mostrarEjecucionExitosa();
    this.finCU();
  }

  /** Paso 11: `Gestor -> bolsinSeleccionado : recibir(datosRecepcion, fechaHoraActual, responsableCE)`. */
  actualizarEstadoBolsin() {
    this.#fechaHoraActual = this.obtenerFechaHoraActual();
    const responsableCE = this.#sesion.conocerEmpleado();
    this.#bolsinSeleccionado.recibir(this.#datosRecepcion, this.#fechaHoraActual, responsableCE);
  }

  /** @returns {string} fecha y hora actual en ISO-8601 */
  obtenerFechaHoraActual() {
    return new Date().toISOString();
  }

  /** Fin del caso de uso. */
  finCU() {
    this.#reiniciar();
  }

  #reiniciar() {
    this.#cmUsuarioLog = null;
    this.#bolsinesEstadoEnviado = [];
    this.#bolsinSeleccionado = null;
    this.#datosRecepcion = null;
    this.#fechaHoraActual = null;
  }
}

module.exports = GestorRegistrarRecepcionBolsin;
