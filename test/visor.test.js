// Visor de datos guardados: solo lectura, historiales con un único cambio vigente y contraseñas ocultas.
const test = require("node:test");
const assert = require("node:assert/strict");
const { crearPersistencia } = require("../persistencia");

test("el visor muestra los historiales y todas las tablas sin exponer contraseñas", async (t) => {
  const persistencia = crearPersistencia({ storage: ":memory:" });
  t.after(() => persistencia.cerrar());
  await persistencia.inicializar();

  const historiales = await persistencia.visorDatos.historiales();
  for (const contexto of ["bolsin", "remito", "documentacion"]) {
    const vigentes = {};
    for (const fila of historiales[contexto]) vigentes[fila.identificador] = (vigentes[fila.identificador] ?? 0) + fila.vigente;
    assert.ok(Object.keys(vigentes).length > 0, `sin historial de ${contexto}`);
    assert.ok(Object.values(vigentes).every((cantidad) => cantidad === 1), `${contexto}: cada historial tiene un único cambio vigente`);
  }
  assert.deepEqual(historiales.bolsin.filter((f) => f.identificador === "B-5500-RV").map((f) => f.estado),
    ["Enviado", "Recibido en CM destino"]);

  const tablas = await persistencia.visorDatos.tablas();
  assert.ok(tablas.some((tabla) => tabla.nombre === "cambio_estado_documentacion"));
  const usuarios = tablas.find((tabla) => tabla.nombre === "usuario").filas;
  assert.ok(usuarios.length > 0 && usuarios.every((usuario) => usuario.password === "(oculto)"));
});
