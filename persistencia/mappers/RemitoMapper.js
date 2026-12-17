const Remito = require("../../clases/Remito");
const DetalleRemitos = require("../../clases/DetalleRemitos");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const DocumentacionMapper = require("./DocumentacionMapper");
const { aISO, porId } = require("./utilidades");

class RemitoMapper {
  #modelos;
  #ctx;
  #documentacionMapper;
  #cambioMapper;

  constructor(modelos, ctx, documentacionMapper, cambioMapper) {
    this.#modelos = modelos;
    this.#ctx = ctx;
    this.#documentacionMapper = documentacionMapper;
    this.#cambioMapper = cambioMapper;
  }

  aDominio(fila) {
    const remito = new Remito(
      aISO(fila.fecha),
      fila.numero,
      fila.remito,
      porId(fila.detalles).map((detalle) =>
        new DetalleRemitos(detalle.areaCMCDestino, this.#documentacionMapper.aDominio(detalle.documentacion))),
      porId(fila.cambiosEstado).map((cambio) => this.#cambioMapper.aDominio(cambio))
    );
    this.#ctx.setId(remito, fila.id);
    return remito;
  }

  async guardar(remito, bolsinId, transaction) {
    const { fecha, numero, remito: descripcion, detalles, cambiosEstado } = remito.getDatosPersistencia();
    let id = this.#ctx.getId(remito);
    if (!id) {
      const [fila] = await this.#modelos.Remito.findOrCreate({
        where: { numero },
        defaults: { fecha, remito: descripcion, bolsinId },
        transaction,
      });
      id = fila.id;
      this.#ctx.setId(remito, id);
    }
    await this.#cambioMapper.guardarTodos(cambiosEstado, id, transaction);
    for (const detalle of detalles) {
      const { areaCMCDestino, documentacion } = detalle.getDatosPersistencia();
      const documentacionId = await this.#documentacionMapper.guardar(documentacion, transaction);
      await this.#modelos.DetalleRemito.findOrCreate({
        where: { remitoId: id, documentacionId },
        defaults: { areaCMCDestino },
        transaction,
      });
    }
    return id;
  }

  static inclusion() {
    return {
      association: "remitos",
      include: [
        { association: "detalles", include: [DocumentacionMapper.inclusion()] },
        CambioEstadoMapper.inclusion(),
      ],
    };
  }
}

module.exports = RemitoMapper;
