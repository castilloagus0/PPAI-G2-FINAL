const definirComisionMedica = require("./ComisionMedicaModelo");
const definirEmpleado = require("./EmpleadoModelo");
const definirUsuario = require("./UsuarioModelo");
const definirRol = require("./RolModelo");
const definirEstado = require("./EstadoModelo");
const definirTipoDocumentacion = require("./TipoDocumentacionModelo");
const definirBolsin = require("./BolsinModelo");
const definirRemito = require("./RemitoModelo");
const definirDetalleRemito = require("./DetalleRemitoModelo");
const definirDocumentacion = require("./DocumentacionModelo");
const definirCambioEstado = require("./CambioEstadoModelo");

/** Define todos los modelos (tablas) y sus asociaciones (claves foráneas). */
function definirModelos(sequelize) {
  const m = {
    ComisionMedica: definirComisionMedica(sequelize),
    Empleado: definirEmpleado(sequelize),
    Usuario: definirUsuario(sequelize),
    Rol: definirRol(sequelize),
    Estado: definirEstado(sequelize),
    TipoDocumentacion: definirTipoDocumentacion(sequelize),
    Bolsin: definirBolsin(sequelize),
    Remito: definirRemito(sequelize),
    DetalleRemito: definirDetalleRemito(sequelize),
    Documentacion: definirDocumentacion(sequelize),
    CambioEstadoBolsin: definirCambioEstado(sequelize, "CambioEstadoBolsin", "cambio_estado_bolsin"),
    CambioEstadoRemito: definirCambioEstado(sequelize, "CambioEstadoRemito", "cambio_estado_remito"),
    CambioEstadoDocumentacion: definirCambioEstado(sequelize, "CambioEstadoDocumentacion", "cambio_estado_documentacion"),
  };
  const fk = (name, allowNull = false) => ({ foreignKey: { name, allowNull } });

  // Empleado → ComisionMedica; Usuario → Empleado; Usuario → Rol
  m.Empleado.belongsTo(m.ComisionMedica, { as: "comisionMedica", ...fk("comisionMedicaId") });
  m.Usuario.belongsTo(m.Empleado, { as: "empleado", ...fk("empleadoId") });
  m.Usuario.belongsTo(m.Rol, { as: "rol", ...fk("rolId") });

  // Bolsin: origen, destino, remitos y cambios de estado
  m.Bolsin.belongsTo(m.ComisionMedica, { as: "origen", ...fk("origenId") });
  m.Bolsin.belongsTo(m.ComisionMedica, { as: "destino", ...fk("destinoId") });
  m.Bolsin.hasMany(m.Remito, { as: "remitos", ...fk("bolsinId", true) });
  m.Remito.belongsTo(m.Bolsin, { as: "bolsin", ...fk("bolsinId", true) });

  // Remito → DetalleRemito → Documentacion → TipoDocumentacion
  m.Remito.hasMany(m.DetalleRemito, { as: "detalles", ...fk("remitoId") });
  m.DetalleRemito.belongsTo(m.Remito, { as: "remito", ...fk("remitoId") });
  m.DetalleRemito.belongsTo(m.Documentacion, { as: "documentacion", ...fk("documentacionId") });
  m.Documentacion.belongsTo(m.TipoDocumentacion, { as: "tipoDocumentacion", ...fk("tipoDocumentacionId") });

  // Historiales de cambios de estado: estado + empleado responsable
  for (const [entidad, cambio, clave] of [
    [m.Bolsin, m.CambioEstadoBolsin, "bolsinId"],
    [m.Remito, m.CambioEstadoRemito, "remitoId"],
    [m.Documentacion, m.CambioEstadoDocumentacion, "documentacionId"],
  ]) {
    entidad.hasMany(cambio, { as: "cambiosEstado", ...fk(clave) });
    cambio.belongsTo(m.Estado, { as: "estado", ...fk("estadoId") });
    cambio.belongsTo(m.Empleado, { as: "responsableCE", ...fk("responsableId", true) });
  }

  return m;
}

module.exports = definirModelos;
