// CU 28: flujo básico de punta a punta (gestor + dominio + SQLite) y validaciones del gestor.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { crearPersistencia } = require("../persistencia");
const GestorRegistrarRecepcionBolsin = require("../gestor/GestorRegistrarRecepcionBolsin");
const Sesion = require("../clases/Sesion");

/** Pantalla de prueba: registra los mensajes Gestor -> Pantalla en orden. */
function crearPantalla() {
  const mensajes = [];
  const pantalla = new Proxy({}, { get: (_, mensaje) => (...argumentos) => mensajes.push({ mensaje, argumentos }) });
  return { pantalla, mensajes };
}

async function prepararGestor(storage, nombreUsuario = "ebolsines") {
  const persistencia = crearPersistencia({ storage });
  await persistencia.inicializar();
  const usuario = await persistencia.repositorios.usuarios.buscarPorNombre(nombreUsuario);
  const { pantalla, mensajes } = crearPantalla();
  const gestor = new GestorRegistrarRecepcionBolsin(pantalla, new Sesion(new Date().toISOString(), usuario), persistencia.repositorios.bolsines);
  return { persistencia, gestor, mensajes };
}

const nombresEstado = (cambios) => cambios.map((cambio) => cambio.getEstado().getNombre());

test("flujo básico: mensajes en el orden del DS, transiciones del State y persistencia", async (t) => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "ppai-cu28-"));
  t.after(() => fs.rmSync(carpeta, { recursive: true, force: true }));
  const archivo = path.join(carpeta, "ppai.sqlite");

  const { persistencia, gestor, mensajes } = await prepararGestor(archivo);
  await gestor.registrarRecepcionBolsin();
  // Paso 3: solo bolsines con destino Villa María y estado vigente Enviado.
  // Se excluyen B-7000-SL (Villa María es su origen) y B-5500-RV (ya recibido).
  assert.deepEqual(mensajes[0], { mensaje: "mostrarCMUsuarioLog", argumentos: ["Villa María"] });
  assert.deepEqual(mensajes[1].argumentos[0].map((b) => b.numeroPrecinto), ["B-9843-XC", "B-8821-KL", "B-7734-MN", "B-6612-PQ"]);
  assert.deepEqual(mensajes[1].argumentos[0][0], { numeroPrecinto: "B-9843-XC", cmOrigen: "Córdoba" });

  gestor.tomarSeleccionBolsin("B-9843-XC");
  assert.deepEqual(mensajes[2].argumentos[0][0], {
    numero: "RM-2023-00124",
    documentacion: [
      { asunto: "Expediente Médico Junta Médica #445", tipoDocumentacion: "Original" },
      { asunto: "Estudios Complementarios (Rayos X)", tipoDocumentacion: "Copia" },
    ],
  });
  assert.deepEqual(mensajes[3].argumentos[0].map((o) => o.codigo), [ // paso 7: las cuatro opciones
    "contenidoIgualAlRegistrado", "faltaDocumentacion", "documentacionNoCorrespondeAlDestino", "redirigirAOtraArea",
  ]);

  gestor.tomarSeleccionOpcion("contenidoIgualAlRegistrado");
  assert.deepEqual(mensajes[4], { mensaje: "mostrarSolicitudConfirmacion", argumentos: ["contenidoIgualAlRegistrado"] });
  await gestor.tomarConfirmacionOpc();
  assert.deepEqual(mensajes.map((m) => m.mensaje), [
    "mostrarCMUsuarioLog", "mostrarBolsinesEstadoEnviado", "mostrarDatosRemitos",
    "mostrarOpcionesRecepcionBolsin", "mostrarSolicitudConfirmacion", "mostrarEjecucionExitosa",
  ]);
  await persistencia.cerrar();

  // Se reabre la base, como un reinicio del servidor o del contenedor.
  const reabierta = crearPersistencia({ storage: archivo });
  await reabierta.inicializar();
  const bolsin = (await reabierta.repositorios.bolsines.buscarPorPrecinto("B-9843-XC")).getDatosPersistencia();
  assert.deepEqual(nombresEstado(bolsin.cambiosEstado), ["Enviado", "Recibido en CM destino"]);
  const [anterior, vigente] = bolsin.cambiosEstado.map((c) => c.getDatosPersistencia());
  assert.equal(anterior.fechaHoraFin, vigente.fechaHoraInicio); // setFechaHoraFin(fechaHoraActual)
  assert.equal(vigente.fechaHoraFin, null);
  assert.equal(vigente.responsableCE.getDatosPersistencia().legajo, "EB-1024"); // empleado del usuario logueado

  for (const remito of bolsin.remitos) {
    const datosRemito = remito.getDatosPersistencia();
    assert.deepEqual(nombresEstado(datosRemito.cambiosEstado), ["En Bolsín Enviado", "Recibido y Aceptado"]);
    assert.equal(datosRemito.cambiosEstado.filter((c) => c.sosActual()).length, 1);
    for (const detalle of datosRemito.detalles) {
      const doc = detalle.getDocumentacion().getDatosPersistencia();
      assert.deepEqual(nombresEstado(doc.cambiosEstado),
        ["Registrada", "En Remito", "En Bolsín Saliente", "En Bolsín Enviado", "Recibida y Aceptada"]);
      assert.equal(doc.cambiosEstado.filter((c) => c.sosActual()).length, 1);
      assert.equal(doc.cambiosEstado.at(-1).getDatosPersistencia().responsableCE.getDatosPersistencia().legajo, "EB-1024");
    }
  }

  // El bolsín recibido ya no aparece entre los enviados.
  const { gestor: otroGestor, mensajes: otrosMensajes } = await prepararGestor(archivo);
  await otroGestor.registrarRecepcionBolsin();
  assert.ok(!otrosMensajes[1].argumentos[0].some((b) => b.numeroPrecinto === "B-9843-XC"));
  await reabierta.cerrar();
});

test("el gestor rechaza selecciones fuera del flujo modelado", async (t) => {
  const { persistencia, gestor } = await prepararGestor(":memory:");
  t.after(() => persistencia.cerrar());
  await gestor.registrarRecepcionBolsin();
  assert.throws(() => gestor.tomarSeleccionBolsin("NO-EXISTE"), /no está entre los bolsines enviados/);
  assert.throws(() => gestor.tomarSeleccionBolsin("B-7000-SL"), /no está entre los bolsines enviados/);
  assert.throws(() => gestor.tomarSeleccionOpcion("contenidoIgualAlRegistrado"), /Primero seleccioná un bolsín/);
  await assert.rejects(() => gestor.tomarConfirmacionOpc(), /pendiente de confirmación/);
  gestor.tomarSeleccionBolsin("B-8821-KL");
  for (const opcion of ["faltaDocumentacion", "documentacionNoCorrespondeAlDestino", "redirigirAOtraArea"]) {
    assert.throws(() => gestor.tomarSeleccionOpcion(opcion), /flujo alternativo que no está implementado/);
  }
  assert.throws(() => gestor.tomarSeleccionOpcion("otra"), /no es válida/);
});

test("cada usuario ve solo los bolsines enviados a su comisión médica", async (t) => {
  const { persistencia, gestor, mensajes } = await prepararGestor(":memory:", "ebolsines.central");
  t.after(() => persistencia.cerrar());
  await gestor.registrarRecepcionBolsin();
  assert.equal(mensajes[0].argumentos[0], "Comisión Médica Central");
  assert.deepEqual(mensajes[1].argumentos[0].map((b) => b.numeroPrecinto), ["C-9843-XC", "C-8821-KL"]);
});
