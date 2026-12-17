/**
 * PantallaRegistrarRecepcionBolsin <<boundary>> (DC).
 * - Los mensajes Encargado -> Pantalla son los eventos de la interfaz.
 * - Los mensajes Pantalla -> Gestor se envían por HTTP a /api/gestor/<mensaje>.
 * - Los mensajes Gestor -> Pantalla vuelven en la respuesta y se ejecutan
 *   sobre esta misma instancia, en el orden en que el gestor los envió.
 */
class PantallaRegistrarRecepcionBolsin {
  // Atributos del DC
  #cmUsuarioLog;            // nombre de la CM del usuario logueado (paso 2)
  #bolsinesEstadoEnviado;   // datos de los bolsines en estado enviado (paso 4)
  #bolsinSeleccionado;      // número de precinto del bolsín seleccionado (paso 5)
  #opcionesRecepcionBolsin; // opciones de recepción del bolsín (paso 7)
  #opcionSeleccionada;      // opción de recepción elegida (paso 8)
  #opcionCancelar;          // botón para cancelar el caso de uso (Observación 1)
  #opcionConfirmar;         // botón para confirmar la selección (paso 10)

  #procesando = false;
  #habilitarAlTerminar = false;

  static #MENSAJES_DEL_GESTOR = [
    "mostrarCMUsuarioLog", "mostrarBolsinesEstadoEnviado", "mostrarDatosRemitos",
    "mostrarOpcionesRecepcionBolsin", "mostrarSolicitudConfirmacion", "mostrarEjecucionExitosa",
  ];

  constructor() {
    this.#cmUsuarioLog = null;
    this.#bolsinesEstadoEnviado = [];
    this.#bolsinSeleccionado = null;
    this.#opcionesRecepcionBolsin = [];
    this.#opcionSeleccionada = null;
    this.#opcionCancelar = document.getElementById("btnCancelar");
    this.#opcionConfirmar = document.getElementById("btnConfirmar");
    this.#configurarEventos();
  }

  /** Paso 1: `Encargado -> Pantalla : habilitarVentana()`. */
  async habilitarVentana() {
    document.getElementById("modalConfirmacion").classList.add("hidden");
    this.#limpiarSeleccion();
    await this.#enviarAlGestor("registrarRecepcionBolsin");
  }

  /** Paso 2: `Gestor -> Pantalla : mostrarCMUsuarioLog(nombreCMUsuarioLog)`. @param {string} nombreCMUsuarioLog */
  mostrarCMUsuarioLog(nombreCMUsuarioLog) {
    this.#cmUsuarioLog = nombreCMUsuarioLog;
    document.getElementById("cmActual").textContent = this.#cmUsuarioLog;
    document.getElementById("cmSede").textContent = this.#cmUsuarioLog;
  }

  /**
   * Paso 4: `Gestor -> Pantalla : mostrarBolsinesEstadoEnviado(datosBolsines)`.
   * @param {{numeroPrecinto: string, cmOrigen: string}[]} datosBolsines
   */
  mostrarBolsinesEstadoEnviado(datosBolsines) {
    this.#bolsinesEstadoEnviado = datosBolsines;
    const cuerpoTabla = document.getElementById("tablaBolsines");
    cuerpoTabla.replaceChildren();
    for (const bolsin of this.#bolsinesEstadoEnviado) {
      const fila = cuerpoTabla.insertRow();
      fila.dataset.precinto = bolsin.numeroPrecinto;
      fila.tabIndex = 0;
      const marca = document.createElement("span");
      marca.className = "radio-dot";
      fila.insertCell().appendChild(marca);
      fila.insertCell().textContent = bolsin.cmOrigen;
      const precinto = fila.insertCell();
      precinto.className = "precinto";
      precinto.textContent = bolsin.numeroPrecinto;
      const seleccionar = () => this.tomarSeleccionBolsin(bolsin.numeroPrecinto);
      fila.addEventListener("click", seleccionar);
      fila.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); seleccionar(); }
      });
    }
    this.filtrarBolsines();
  }

  /**
   * Paso 6: `Gestor -> Pantalla : mostrarDatosRemitos(datosRemitos)`.
   * @param {{numero: string, documentacion: {asunto: string, tipoDocumentacion: string}[]}[]} datosRemitos
   */
  mostrarDatosRemitos(datosRemitos) {
    const contenedor = document.getElementById("remitosContainer");
    contenedor.replaceChildren();
    datosRemitos.forEach((remito, indice) => {
      const bloque = document.createElement("article");
      bloque.className = `remito ${indice === 0 ? "open" : ""}`;
      const boton = document.createElement("button");
      boton.className = "remito-header";
      boton.type = "button";
      boton.setAttribute("aria-expanded", String(indice === 0));
      const icono = document.createElement("span");
      icono.className = "remito-icon";
      icono.textContent = "▱";
      const titulo = document.createElement("span");
      titulo.append("Nro. de Remito: ");
      const numero = document.createElement("strong");
      numero.textContent = remito.numero;
      titulo.appendChild(numero);
      const chevron = document.createElement("span");
      chevron.className = "chevron";
      chevron.textContent = indice === 0 ? "^" : "⌄";
      boton.append(icono, titulo, chevron);

      const cuerpo = document.createElement("div");
      cuerpo.className = "remito-body";
      const tabla = document.createElement("table");
      tabla.className = "docs-table";
      const encabezado = tabla.createTHead().insertRow();
      for (const texto of ["Asunto", "Tipo de documentación"]) {
        const celda = document.createElement("th");
        celda.scope = "col";
        celda.textContent = texto;
        encabezado.appendChild(celda);
      }
      const filas = tabla.createTBody();
      for (const documentacion of remito.documentacion) {
        const fila = filas.insertRow();
        fila.insertCell().textContent = documentacion.asunto;
        fila.insertCell().textContent = documentacion.tipoDocumentacion;
      }
      cuerpo.appendChild(tabla);
      boton.addEventListener("click", () => {
        const abierto = bloque.classList.toggle("open");
        boton.setAttribute("aria-expanded", String(abierto));
        chevron.textContent = abierto ? "^" : "⌄";
      });
      bloque.append(boton, cuerpo);
      contenedor.appendChild(bloque);
    });
  }

  /**
   * Paso 7: `Gestor -> Pantalla : mostrarOpcionesRecepcionBolsin(opcionesRecepcionBolsin)`.
   * @param {{codigo: string, descripcion: string, habilitada: boolean}[]} opcionesRecepcionBolsin
   */
  mostrarOpcionesRecepcionBolsin(opcionesRecepcionBolsin) {
    this.#opcionesRecepcionBolsin = opcionesRecepcionBolsin;
    const contenedor = document.getElementById("opcionesContainer");
    contenedor.replaceChildren();
    for (const opcion of this.#opcionesRecepcionBolsin) {
      const etiqueta = document.createElement("label");
      etiqueta.className = "option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "opcionRecepcion";
      radio.value = opcion.codigo;
      radio.disabled = !opcion.habilitada;
      radio.addEventListener("change", () => { this.#opcionSeleccionada = opcion.codigo; });
      const texto = document.createElement("span");
      texto.textContent = opcion.descripcion;
      if (!opcion.habilitada) {
        const nota = document.createElement("small");
        nota.textContent = " Flujo alternativo no implementado en esta entrega.";
        texto.appendChild(nota);
      }
      etiqueta.append(radio, texto);
      contenedor.appendChild(etiqueta);
    }
    this.#opcionSeleccionada = null;
    document.getElementById("opcionesForm").hidden = false;
    document.getElementById("btnRegistrar").disabled = false;
  }

  /** Paso 5: `Encargado -> Pantalla` y `Pantalla -> Gestor : tomarSeleccionBolsin(numeroPrecinto)`. */
  async tomarSeleccionBolsin(numeroPrecinto) {
    if (this.#procesando) return;
    this.#limpiarSeleccion();
    this.#bolsinSeleccionado = numeroPrecinto;
    document.getElementById("precintoSeleccionado").textContent = `# ${numeroPrecinto}`;
    document.querySelectorAll("#tablaBolsines tr").forEach((fila) =>
      fila.classList.toggle("selected", fila.dataset.precinto === numeroPrecinto));
    await this.#enviarAlGestor("tomarSeleccionBolsin", numeroPrecinto);
  }

  /**
   * Paso 8: `Encargado -> Pantalla : tomarSeleccionOpcion(opcionRecepcion)` y
   * `Pantalla -> Gestor : tomarSeleccionOpcion(opcionRecepcion)`.
   * @param {string|null} opcionRecepcion código de la opción marcada
   */
  async tomarSeleccionOpcion(opcionRecepcion) {
    if (!this.#bolsinSeleccionado) return;
    if (!opcionRecepcion) {
      this.#mostrarMensaje("Seleccioná una opción de recepción del bolsín.", true);
      return;
    }
    await this.#enviarAlGestor("tomarSeleccionOpcion", opcionRecepcion);
  }

  /**
   * Paso 9: `Gestor -> Pantalla : mostrarSolicitudConfirmacion(opcionRecepcion)`.
   * @param {string} opcionRecepcion
   */
  mostrarSolicitudConfirmacion(opcionRecepcion) {
    const opcion = this.#opcionesRecepcionBolsin.find((item) => item.codigo === opcionRecepcion);
    document.getElementById("mensajeConfirmacion").textContent =
      `Bolsín ${this.#bolsinSeleccionado}: «${opcion?.descripcion ?? opcionRecepcion}». ¿Confirmás la recepción?`;
    document.getElementById("modalConfirmacion").classList.remove("hidden");
    this.#opcionConfirmar.focus();
  }

  /**
   * Paso 10: `Encargado -> Pantalla : confirmarSeleccionOpc()`; la pantalla envía
   * `Pantalla -> Gestor : tomarConfirmacionOpc()`.
   */
  async confirmarSeleccionOpc() {
    document.getElementById("modalConfirmacion").classList.add("hidden");
    await this.#enviarAlGestor("tomarConfirmacionOpc");
  }

  /** Paso 12: `Gestor -> Pantalla : mostrarEjecucionExitosa()`. */
  mostrarEjecucionExitosa() {
    this.#mostrarMensaje(`Se registró la recepción del bolsín ${this.#bolsinSeleccionado} y se notificó a la CM de origen.`, false);
    this.#habilitarAlTerminar = true; // la ventana se vuelve a habilitar con el listado actualizado
  }

  /**
   * Flujos alternativos A1 y A2 (no están modelados en el análisis, que cubre
   * solo el flujo básico). Paso 4 «filtrando por alguno de estos datos»: si
   * ningún bolsín coincide con el filtro, el sistema lo informa.
   */
  filtrarBolsines() {
    const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
    const precinto = normalizar(document.getElementById("filtroPrecinto").value);
    const origen = normalizar(document.getElementById("filtroOrigen").value);
    const coincidePrecinto = (bolsin) => normalizar(bolsin.numeroPrecinto).includes(precinto);
    const coincideOrigen = (bolsin) => normalizar(bolsin.cmOrigen).includes(origen);
    const visibles = new Set(this.#bolsinesEstadoEnviado
      .filter((bolsin) => coincidePrecinto(bolsin) && coincideOrigen(bolsin))
      .map((bolsin) => bolsin.numeroPrecinto));

    document.querySelectorAll("#tablaBolsines tr").forEach((fila) => {
      fila.hidden = !visibles.has(fila.dataset.precinto);
    });

    let aviso = "";
    if (this.#bolsinesEstadoEnviado.length === 0) {
      aviso = "No hay bolsines en estado enviado para tu comisión médica.";
    } else if (visibles.size === 0) {
      if (precinto && !this.#bolsinesEstadoEnviado.some(coincidePrecinto)) {
        aviso = "No se encuentra bolsín con el número de precinto ingresado."; // A1
      } else if (origen && !this.#bolsinesEstadoEnviado.some(coincideOrigen)) {
        aviso = "No se encuentra bolsín con la CM de origen ingresada."; // A2
      } else {
        aviso = "No se encuentra bolsín con el número de precinto y la CM de origen ingresados.";
      }
    }
    const sinBolsines = document.getElementById("sinBolsines");
    sinBolsines.textContent = aviso;
    sinBolsines.hidden = aviso === "";

    if (this.#bolsinSeleccionado && !visibles.has(this.#bolsinSeleccionado)) this.#limpiarSeleccion();
  }

  // ---- Auxiliares de la interfaz ----

  #configurarEventos() {
    document.getElementById("btnRegistrar").addEventListener("click", () => this.tomarSeleccionOpcion(this.#opcionSeleccionada));
    this.#opcionConfirmar.addEventListener("click", () => this.confirmarSeleccionOpc());
    // Observación 1: el encargado puede cancelar el caso de uso cuando lo decida.
    this.#opcionCancelar.addEventListener("click", () => this.habilitarVentana());
    document.getElementById("btnCancelarConfirmacion").addEventListener("click", () => this.habilitarVentana());
    document.getElementById("filtroPrecinto").addEventListener("input", () => this.filtrarBolsines());
    document.getElementById("filtroOrigen").addEventListener("input", () => this.filtrarBolsines());
  }

  /** Envía un mensaje Pantalla -> Gestor y ejecuta los mensajes Gestor -> Pantalla de la respuesta. */
  async #enviarAlGestor(mensaje, ...argumentos) {
    this.#procesando = true;
    this.#habilitarAlTerminar = false;
    document.getElementById("btnRegistrar").disabled = true;
    try {
      const respuesta = await fetch(`/api/gestor/${mensaje}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ argumentos }),
      });
      const resultado = await respuesta.json();
      if (resultado.error) {
        this.#mostrarMensaje(resultado.error, true);
        if (mensaje === "tomarConfirmacionOpc") this.#habilitarAlTerminar = true;
        return;
      }
      for (const { mensaje: mensajeDelGestor, argumentos: argumentosDelGestor } of resultado.mensajes) {
        if (PantallaRegistrarRecepcionBolsin.#MENSAJES_DEL_GESTOR.includes(mensajeDelGestor)) {
          this[mensajeDelGestor](...argumentosDelGestor);
        }
      }
    } catch {
      this.#mostrarMensaje("No se pudo comunicar con el sistema.", true);
    } finally {
      this.#procesando = false;
      document.getElementById("btnRegistrar").disabled = !this.#bolsinSeleccionado || this.#opcionesRecepcionBolsin.length === 0;
    }
    if (this.#habilitarAlTerminar) await this.habilitarVentana();
  }

  #limpiarSeleccion() {
    this.#bolsinSeleccionado = null;
    this.#opcionSeleccionada = null;
    this.#opcionesRecepcionBolsin = [];
    document.getElementById("precintoSeleccionado").textContent = "Sin selección";
    document.getElementById("remitosContainer").replaceChildren();
    document.getElementById("opcionesContainer").replaceChildren();
    document.getElementById("opcionesForm").hidden = true;
    document.getElementById("btnRegistrar").disabled = true;
    document.querySelectorAll("#tablaBolsines tr.selected").forEach((fila) => fila.classList.remove("selected"));
  }

  #mostrarMensaje(mensaje, esError) {
    const toast = document.getElementById("toast");
    toast.textContent = mensaje;
    toast.classList.toggle("toast-error", esError);
    toast.classList.remove("hidden");
    clearTimeout(this.#temporizadorToast);
    this.#temporizadorToast = setTimeout(() => toast.classList.add("hidden"), 4500);
  }

  #temporizadorToast = null;
}
