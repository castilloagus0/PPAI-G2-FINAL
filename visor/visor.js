// Visor de datos guardados: muestra lo que devuelve GET /api/datos. Solo lectura.
(() => {
  const $ = (id) => document.getElementById(id);

  // SQLite guarda las fechas como "2026-06-19 10:00:00.000 +00:00".
  const formatearFecha = (valor) => {
    if (!valor) return "—";
    const fecha = new Date(String(valor).replace(" ", "T").replace(" +00:00", "Z"));
    return Number.isNaN(fecha.getTime()) ? String(valor) : fecha.toLocaleString("es-AR");
  };

  function tabla(columnas, filas, celdas, claseFila = () => "") {
    const elemento = document.createElement("table");
    const encabezado = elemento.createTHead().insertRow();
    for (const columna of columnas) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = columna;
      encabezado.appendChild(th);
    }
    const cuerpo = elemento.createTBody();
    for (const fila of filas) {
      const tr = cuerpo.insertRow();
      const clase = claseFila(fila);
      if (clase) tr.className = clase;
      for (const valor of celdas(fila)) tr.insertCell().textContent = valor ?? "—";
    }
    if (filas.length === 0) {
      const celda = cuerpo.insertRow().insertCell();
      celda.colSpan = columnas.length;
      celda.textContent = "Sin filas.";
    }
    const contenedor = document.createElement("div");
    contenedor.className = "scroll";
    contenedor.appendChild(elemento);
    return contenedor;
  }

  function mostrarHistorial(contenedor, filas, etiquetaDetalle) {
    const texto = $("filtro").value.trim().toLowerCase();
    const visibles = filas.filter((f) =>
      !texto || `${f.identificador} ${f.detalle}`.toLowerCase().includes(texto));
    contenedor.replaceChildren(tabla(
      ["Identificador", etiquetaDetalle, "Estado", "Inicio", "Fin", "Responsable"],
      visibles,
      (f) => [f.identificador, f.detalle, f.estado, formatearFecha(f.inicio), formatearFecha(f.fin),
        f.legajo ? `${f.responsable} (${f.legajo})` : "—"],
      (f) => (f.vigente ? "vigente" : "")
    ));
  }

  let datos = null;

  function render() {
    if (!datos) return;
    mostrarHistorial($("histBolsin"), datos.historiales.bolsin, "CM origen → destino");
    mostrarHistorial($("histRemito"), datos.historiales.remito, "Bolsín");
    mostrarHistorial($("histDocumentacion"), datos.historiales.documentacion, "Asunto");

    const lista = $("listaTablas");
    lista.replaceChildren();
    for (const { nombre, columnas, filas } of datos.tablas) {
      const detalles = document.createElement("details");
      const resumen = document.createElement("summary");
      resumen.textContent = `${nombre} (${filas.length} fila${filas.length === 1 ? "" : "s"})`;
      detalles.append(resumen, tabla(columnas, filas, (fila) => columnas.map((c) => fila[c])));
      lista.appendChild(detalles);
    }
  }

  async function cargar() {
    $("error").hidden = true;
    try {
      const respuesta = await fetch("/api/datos");
      const resultado = await respuesta.json();
      if (resultado.error) throw new Error(resultado.error);
      datos = resultado;
      render();
    } catch (error) {
      $("error").textContent = `No se pudieron leer los datos: ${error.message}`;
      $("error").hidden = false;
    }
  }

  document.querySelectorAll("[data-seccion]").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll("[data-seccion]").forEach((b) => b.setAttribute("aria-selected", String(b === boton)));
      $("historiales").hidden = boton.dataset.seccion !== "historiales";
      $("tablas").hidden = boton.dataset.seccion !== "tablas";
    });
  });
  $("filtro").addEventListener("input", render);
  $("btnActualizar").addEventListener("click", cargar);
  cargar();
})();
