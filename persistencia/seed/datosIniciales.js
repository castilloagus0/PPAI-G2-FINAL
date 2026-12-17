const crypto = require("crypto");
const Bolsin = require("../../clases/Bolsin");
const CambioEstadoBolsin = require("../../clases/CambioEstadoBolsin");
const CambioEstadoDocumentacion = require("../../clases/CambioEstadoDocumentacion");
const CambioEstadoRemito = require("../../clases/CambioEstadoRemito");
const ComisionMedica = require("../../clases/ComisionMedica");
const DetalleRemitos = require("../../clases/DetalleRemitos");
const Documentacion = require("../../clases/Documentacion");
const Empleado = require("../../clases/Empleado");
const Remito = require("../../clases/Remito");
const Rol = require("../../clases/Rol");
const TipoDocumentacion = require("../../clases/TipoDocumentacion");
const Usuario = require("../../clases/Usuario");
const { EnviadoBolsin } = require("../../clases/EstadoBolsin");
const { EnBolsinEnviadoRemito } = require("../../clases/EstadoRemito");
const { Registrada } = require("../../clases/EstadoDocumentacion");
const EstadoMapper = require("../mappers/EstadoMapper");

/** Hash scrypt con sal aleatoria: el sistema nunca guarda contraseñas en texto plano. */
function hashPassword(password) {
  const sal = crypto.randomBytes(16).toString("hex");
  return `scrypt$${sal}$${crypto.scryptSync(password, sal, 32).toString("hex")}`;
}

const minutosAntes = (iso, minutos) => new Date(Date.parse(iso) - minutos * 60_000).toISOString();

/** Datos iniciales del sistema, construidos como objetos de dominio. */
function crearDatosIniciales() {
  const cmVillaMaria = new ComisionMedica("CM 01", "Sede Villa María", "villamaria@comisionmedica.gob.ar", "Villa María", "0353-400000");
  const cmCordoba = new ComisionMedica("CM 02", "Av. Colón 123", "cordoba@comisionmedica.gob.ar", "Córdoba", "0351-400000");
  const cmRioCuarto = new ComisionMedica("CM 03", "Sobremonte 456", "riocuarto@comisionmedica.gob.ar", "Río Cuarto", "0358-400000");
  const cmSanFrancisco = new ComisionMedica("CM 04", "Iturraspe 789", "sanfrancisco@comisionmedica.gob.ar", "San Francisco", "03564-400000");
  const cmCarlosPaz = new ComisionMedica("CM 05", "San Martín 321", "carlospaz@comisionmedica.gob.ar", "Carlos Paz", "03541-400000");
  const cmCentral = new ComisionMedica("CMC", "Sede Central", "central@comisionmedica.gob.ar", "Comisión Médica Central", "0351-400010");

  const encargado = {
    villaMaria: new Empleado("EB-1024", "Gómez", "ebolsines@comisionmedica.gob.ar", "Laura", cmVillaMaria),
    central: new Empleado("EB-0001", "Luna", "bolsines.central@comisionmedica.gob.ar", "Martín", cmCentral),
    cordoba: new Empleado("EB-2030", "Paz", "bolsines.cordoba@comisionmedica.gob.ar", "Sofía", cmCordoba),
    rioCuarto: new Empleado("EB-3040", "Ríos", "bolsines.riocuarto@comisionmedica.gob.ar", "Tomás", cmRioCuarto),
    sanFrancisco: new Empleado("EB-4050", "Sosa", "bolsines.sanfrancisco@comisionmedica.gob.ar", "Julieta", cmSanFrancisco),
    carlosPaz: new Empleado("EB-5060", "Vera", "bolsines.carlospaz@comisionmedica.gob.ar", "Diego", cmCarlosPaz),
  };

  const rolEncargado = new Rol("Encargado de Bolsines");
  const usuarios = [
    new Usuario("ebolsines", hashPassword("ppai2026"), rolEncargado, encargado.villaMaria),
    new Usuario("ebolsines.central", hashPassword("ppai2026"), rolEncargado, encargado.central),
    new Usuario("ebolsines.cordoba", hashPassword("ppai2026"), rolEncargado, encargado.cordoba),
  ];

  const tipoOriginal = new TipoDocumentacion("Documentación original recibida desde la CM origen", "Original");
  const tipoCopia = new TipoDocumentacion("Copia de documentación respaldatoria", "Copia");

  /**
   * Documentación enviada: nace Registrada (ME: CU7 / new()) y recorre la ME con
   * sus propios eventos hasta En Bolsín Enviado.
   */
  const documentacion = (asunto, numero, tipo, fechaEnvio, responsable, areaCMCDestino = null) => {
    const fechaBase = minutosAntes(fechaEnvio, 180);
    const doc = new Documentacion(asunto, fechaBase, numero, tipo,
      [new CambioEstadoDocumentacion(fechaBase, new Registrada(), responsable)]);
    doc.remitar(minutosAntes(fechaEnvio, 120), responsable);
    doc.agregarABolsin(true, minutosAntes(fechaEnvio, 60), responsable);
    doc.enviar(fechaEnvio, responsable);
    return new DetalleRemitos(areaCMCDestino, doc);
  };
  const remito = (fechaEnvio, numero, descripcion, detalles, responsable) =>
    new Remito(minutosAntes(fechaEnvio, 120), numero, descripcion, detalles,
      [new CambioEstadoRemito(fechaEnvio, new EnBolsinEnviadoRemito(), responsable)]);
  const bolsin = (fechaEnvio, precinto, numero, peso, origen, destino, responsable, remitos) =>
    new Bolsin(fechaEnvio, precinto, numero, "", peso, origen, destino, remitos,
      [new CambioEstadoBolsin(fechaEnvio, new EnviadoBolsin(), responsable)]);
  const bolsinSimple = (fechaEnvio, precinto, numero, peso, origen, destino, responsable, numeroRemito, numeroDoc, tipo, area) =>
    bolsin(fechaEnvio, precinto, numero, peso, origen, destino, responsable, [
      remito(fechaEnvio, numeroRemito, `Remito asociado al bolsín ${precinto}`,
        [documentacion("Informe médico", numeroDoc, tipo, fechaEnvio, responsable, area)], responsable),
    ]);

  const bolsines = [
    // Destino Villa María (usuario «ebolsines»)
    bolsin("2026-06-20T08:30:00.000Z", "B-9843-XC", "BOLSIN-9843", 1.7, cmCordoba, cmVillaMaria, encargado.cordoba, [
      remito("2026-06-20T08:30:00.000Z", "RM-2023-00124", "Remito asociado al bolsín B-9843-XC", [
        documentacion("Expediente Médico Junta Médica #445", "DOC-445", tipoOriginal, "2026-06-20T08:30:00.000Z", encargado.cordoba),
        documentacion("Estudios Complementarios (Rayos X)", "DOC-446", tipoCopia, "2026-06-20T08:30:00.000Z", encargado.cordoba),
      ], encargado.cordoba),
      remito("2026-06-20T08:30:00.000Z", "RM-2023-00125", "Remito asociado al bolsín B-9843-XC", [
        documentacion("Informe de Evaluación Médica Laboral", "DOC-447", tipoOriginal, "2026-06-20T08:30:00.000Z", encargado.cordoba),
      ], encargado.cordoba),
    ]),
    bolsinSimple("2026-06-20T08:35:00.000Z", "B-8821-KL", "BOLSIN-8821", 1.2, cmRioCuarto, cmVillaMaria, encargado.rioCuarto, "RM-2023-00126", "DOC-448", tipoOriginal),
    bolsinSimple("2026-06-20T08:40:00.000Z", "B-7734-MN", "BOLSIN-7734", 1.4, cmSanFrancisco, cmVillaMaria, encargado.sanFrancisco, "RM-2023-00127", "DOC-449", tipoCopia),
    bolsinSimple("2026-06-20T08:45:00.000Z", "B-6612-PQ", "BOLSIN-6612", 1.1, cmCarlosPaz, cmVillaMaria, encargado.carlosPaz, "RM-2023-00128", "DOC-450", tipoOriginal),
    // Origen Villa María: tiene a Villa María como origen, no se lista para su propio usuario
    bolsinSimple("2026-06-20T08:50:00.000Z", "B-7000-SL", "BOLSIN-7000", 1.0, cmVillaMaria, cmCordoba, encargado.villaMaria, "RM-2023-00129", "DOC-451", tipoOriginal),
    // Destino Comisión Médica Central (usuario «ebolsines.central»)
    bolsin("2026-06-20T09:30:00.000Z", "C-9843-XC", "BOLSIN-9943", 1.7, cmCordoba, cmCentral, encargado.cordoba, [
      remito("2026-06-20T09:30:00.000Z", "RM-2023-00224", "Remito asociado al bolsín C-9843-XC", [
        documentacion("Expediente Médico Junta Médica #545", "DOC-545", tipoOriginal, "2026-06-20T09:30:00.000Z", encargado.cordoba, "Mesa de Entradas"),
        documentacion("Estudios Complementarios (Ecografía)", "DOC-546", tipoCopia, "2026-06-20T09:30:00.000Z", encargado.cordoba, "Área de Evaluaciones"),
      ], encargado.cordoba),
    ]),
    bolsinSimple("2026-06-20T09:35:00.000Z", "C-8821-KL", "BOLSIN-9921", 1.2, cmRioCuarto, cmCentral, encargado.rioCuarto, "RM-2023-00226", "DOC-548", tipoOriginal, "Mesa de Entradas"),
  ];

  // Un bolsín con destino Villa María que ya fue recibido. Su estado vigente es
  // Recibido en CM destino, así que el dominio no lo lista como enviado.
  const recibido = bolsinSimple("2026-06-19T10:00:00.000Z", "B-5500-RV", "BOLSIN-5500", 0.9, cmCordoba, cmVillaMaria, encargado.cordoba, "RM-2023-00120", "DOC-440", tipoOriginal);
  recibido.recibir("contenidoIgualAlRegistrado", "2026-06-19T15:00:00.000Z", encargado.villaMaria);
  bolsines.push(recibido);

  return { estados: EstadoMapper.crearCatalogo(), usuarios, bolsines };
}

/** Persiste los datos iniciales mediante los repositorios. */
async function sembrar(repositorios) {
  const { estados, usuarios, bolsines } = crearDatosIniciales();
  for (const estado of estados) await repositorios.estados.guardar(estado);
  for (const usuario of usuarios) await repositorios.usuarios.guardar(usuario);
  for (const bolsin of bolsines) await repositorios.bolsines.guardar(bolsin);
}

module.exports = { crearDatosIniciales, sembrar };
