/**
 * DS paso 12: `Gestor -> CU 29 : <<include>> notificarRecepcionBolsin(bolsinSeleccionado)`.
 * El CU 29 «Notificar recepción de bolsín» está fuera del alcance de esta entrega.
 * Recibe el bolsín ya recibido y obtiene por sus relaciones la CM de origen, el número
 * de precinto y los remitos; la notificación se registra de manera simulada.
 * @param {import("../clases/Bolsin")} bolsinSeleccionado
 */
function notificarRecepcionBolsin(bolsinSeleccionado) {
  const cmOrigen = bolsinSeleccionado.getCMOrigen().getNombre();
  const cantidadRemitos = bolsinSeleccionado.buscarDatosRemitos().length;
  console.log(
    `[CU 29 simulado] Se notifica a la CM «${cmOrigen}» la recepción del bolsín ` +
      `${bolsinSeleccionado.getNumeroPrecinto()} (${cantidadRemitos} remito/s).`
  );
}

module.exports = { notificarRecepcionBolsin };
