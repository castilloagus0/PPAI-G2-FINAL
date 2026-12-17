const CambioEstadoBolsin = require("../../clases/CambioEstadoBolsin");
const CambioEstadoRemito = require("../../clases/CambioEstadoRemito");
const CambioEstadoDocumentacion = require("../../clases/CambioEstadoDocumentacion");
const EstadoMapper = require("./EstadoMapper");
const ComisionMedicaMapper = require("./ComisionMedicaMapper");
const EmpleadoMapper = require("./EmpleadoMapper");
const RolMapper = require("./RolMapper");
const UsuarioMapper = require("./UsuarioMapper");
const TipoDocumentacionMapper = require("./TipoDocumentacionMapper");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const DocumentacionMapper = require("./DocumentacionMapper");
const RemitoMapper = require("./RemitoMapper");
const BolsinMapper = require("./BolsinMapper");

/** Arma el grafo de mappers sobre un mismo contexto de persistencia. */
function crearMappers(modelos, ctx) {
  const estado = new EstadoMapper(modelos, ctx);
  const comisionMedica = new ComisionMedicaMapper(modelos, ctx);
  const empleado = new EmpleadoMapper(modelos, ctx, comisionMedica);
  const rol = new RolMapper(modelos, ctx);
  const usuario = new UsuarioMapper(modelos, ctx, empleado, rol);
  const tipoDocumentacion = new TipoDocumentacionMapper(modelos, ctx);
  const cambio = (ClaseDominio, modelo, claveDuenio) =>
    new CambioEstadoMapper({ ClaseDominio, modelo, claveDuenio }, ctx, estado, empleado);

  const documentacion = new DocumentacionMapper(modelos, ctx, tipoDocumentacion,
    cambio(CambioEstadoDocumentacion, modelos.CambioEstadoDocumentacion, "documentacionId"));
  const remito = new RemitoMapper(modelos, ctx, documentacion,
    cambio(CambioEstadoRemito, modelos.CambioEstadoRemito, "remitoId"));
  const bolsin = new BolsinMapper(modelos, ctx, comisionMedica, remito,
    cambio(CambioEstadoBolsin, modelos.CambioEstadoBolsin, "bolsinId"));

  return { estado, comisionMedica, empleado, rol, usuario, tipoDocumentacion, documentacion, remito, bolsin };
}

module.exports = crearMappers;
