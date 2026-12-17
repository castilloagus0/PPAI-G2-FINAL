// Patrón State: cada transición de las vistas de análisis y el rechazo de los eventos no modelados.
const test = require("node:test");
const assert = require("node:assert/strict");
const { EnviadoBolsin, RecibidoEnCMDestino, EstadoBolsin } = require("../clases/EstadoBolsin");
const { EnBolsinEnviadoRemito, RecibidoYAceptadoRemito, EstadoRemito } = require("../clases/EstadoRemito");
const Estado = require("../clases/Estado");
const E = require("../clases/EstadoDocumentacion");

// datosRecepcion = opción de recepción elegida en el paso 8 del CU 28.
const docRegistrada = "contenidoIgualAlRegistrado";

test("los estados abstractos no se pueden instanciar", () => {
  assert.throws(() => new EstadoBolsin("x", "x"), TypeError);
  assert.throws(() => new EstadoRemito("x", "x"), TypeError);
  assert.throws(() => new E.EstadoDocumentacion("x"), TypeError);
  assert.throws(() => new Estado("x", "x", "x"), TypeError);
});

test("EstadoBolsin: Enviado --recibir()--> Recibido en CM destino; un bolsín recibido no se vuelve a recibir", () => {
  const enviado = new EnviadoBolsin();
  assert.equal(enviado.esEnviado(), true);
  const recibido = enviado.recibir();
  assert.ok(recibido instanceof RecibidoEnCMDestino);
  assert.equal(recibido.esEnviado(), false);
  assert.throws(() => recibido.recibir(), /No se puede recibir un bolsín/);
});

test("EstadoRemito: solo la salida modelada (contenido igual al registrado) produce Recibido y Aceptado", () => {
  const enviado = new EnBolsinEnviadoRemito();
  const recibido = enviado.recibir(docRegistrada);
  assert.ok(recibido instanceof RecibidoYAceptadoRemito);
  assert.equal(recibido.getAmbito(), "Remito");
  assert.throws(() => recibido.recibir(docRegistrada));
  // Opciones sin transición de Remito en el análisis: no se inventa un destino.
  for (const opcion of ["faltaDocumentacion", "documentacionNoCorrespondeAlDestino", "redirigirAOtraArea"]) {
    assert.throws(() => enviado.recibir(opcion), /No se puede recibir un remito/);
  }
});

test("EstadoDocumentacion: cada transición de MaquinaDeEstados.puml", () => {
  const casos = [
    [new E.Registrada(), (s) => s.remitar(), E.EnRemito],
    [new E.Registrada(), (s) => s.darDebaja(), E.DeBaja],
    [new E.EnRemito(), (s) => s.cancelar(), E.Registrada],
    [new E.EnRemito(), (s) => s.agregarABolsin(true), E.EnBolsinSaliente],
    [new E.EnBolsinSaliente(), (s) => s.modificarDocEnBolsin(true), E.EnBolsinSaliente],
    [new E.EnBolsinSaliente(), (s) => s.eliminarDeBolsin(false), E.EnRemito],
    [new E.EnBolsinSaliente(), (s) => s.enviar(), E.EnBolsinEnviado],
    [new E.EnBolsinEnviado(), (s) => s.recibir(docRegistrada), E.RecibidaYAceptada],
    [new E.EnBolsinEnviado(), (s) => s.recibir("documentacionNoCorrespondeAlDestino"), E.RecibidaYRechazada],
    [new E.EnBolsinEnviado(), (s) => s.recibir("faltaDocumentacion"), E.NoRecibida],
    [new E.EnBolsinEnviado(), (s) => s.recibir("redirigirAOtraArea"), E.ParaRedirigir],
    [new E.NoRecibida(), (s) => s.corregir(), E.Registrada],
    [new E.NoRecibida(), (s) => s.darDebaja(), E.DeBaja],
    [new E.RecibidaYRechazada(), (s) => s.corregir(), E.Registrada],
    [new E.ParaRedirigir(), (s) => s.recibir(docRegistrada), E.RecibidaYAceptada],
    [new E.ParaRedirigir(), (s) => s.rechazar("documentacionNoCorrespondeAlDestino"), E.RecibidaYRechazada],
  ];
  for (const [origen, evento, Destino] of casos) {
    const destino = evento(origen);
    assert.ok(destino instanceof Destino, `${origen.getNombre()} debía pasar a ${Destino.name}`);
    assert.equal(destino.getAmbito(), "Documentacion");
  }
});

test("EstadoDocumentacion: las guardas no cumplidas y los eventos sin salida se rechazan", () => {
  assert.throws(() => new E.EnRemito().agregarABolsin(false), /no está permitido/);
  assert.throws(() => new E.EnBolsinSaliente().modificarDocEnBolsin(false), /no está permitido/);
  assert.throws(() => new E.EnBolsinSaliente().eliminarDeBolsin(true), /no está permitido/);
  assert.throws(() => new E.ParaRedirigir().recibir("documentacionNoCorrespondeAlDestino"), /no está permitido/);
  assert.throws(() => new E.ParaRedirigir().rechazar(docRegistrada), /no está permitido/);
  assert.throws(() => new E.EnBolsinEnviado().recibir("otra"), /guarda/);
  assert.throws(() => new E.Registrada().recibir(docRegistrada), /no está permitido/);
  assert.throws(() => new E.RecibidaYAceptada().corregir(), /no está permitido/);
  assert.throws(() => new E.DeBaja().remitar(), /no está permitido/);
});
