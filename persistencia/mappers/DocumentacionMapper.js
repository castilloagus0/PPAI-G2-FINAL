const Documentacion = require("../../clases/Documentacion");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const { aISO, porId } = require("./utilidades");

class DocumentacionMapper {
  #modelo;
  #ctx;
  #tipoMapper;
  #cambioMapper;

  constructor(modelos, ctx, tipoMapper, cambioMapper) {
    this.#modelo = modelos.Documentacion;
    this.#ctx = ctx;
    this.#tipoMapper = tipoMapper;
    this.#cambioMapper = cambioMapper;
  }

  aDominio(fila) {
    const documentacion = new Documentacion(
      fila.asunto,
      aISO(fila.fechaBase),
      fila.numero,
      this.#tipoMapper.aDominio(fila.tipoDocumentacion),
      porId(fila.cambiosEstado).map((cambio) => this.#cambioMapper.aDominio(cambio))
    );
    this.#ctx.setId(documentacion, fila.id);
    return documentacion;
  }

  async guardar(documentacion, transaction) {
    const { asunto, fechaBase, numero, tipoDocumentacion, cambiosEstado } = documentacion.getDatosPersistencia();
    let id = this.#ctx.getId(documentacion);
    if (!id) {
      const [fila] = await this.#modelo.findOrCreate({
        where: { numero },
        defaults: { asunto, fechaBase, tipoDocumentacionId: await this.#tipoMapper.guardar(tipoDocumentacion, transaction) },
        transaction,
      });
      id = fila.id;
      this.#ctx.setId(documentacion, id);
    }
    await this.#cambioMapper.guardarTodos(cambiosEstado, id, transaction);
    return id;
  }

  static inclusion() {
    return {
      association: "documentacion",
      include: [{ association: "tipoDocumentacion" }, CambioEstadoMapper.inclusion()],
    };
  }
}

module.exports = DocumentacionMapper;
